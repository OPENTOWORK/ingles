'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import ExaminerVoiceVisualizer from '@/components/b2/ExaminerVoiceVisualizer';
import SpeakingExerciseControls from '@/components/b2/SpeakingExerciseControls';
import DraloThinking from '@/components/dralo/DraloThinking';
import { FeedbackCards } from '@/features/speaking/ui/components/FeedbackCards';
import { useMediaRecorder } from '@/features/speaking/ui/hooks/useMediaRecorder';
import { fetchAiUsageStatus } from '@/lib/ai/draloAiClient';
import { LIMIT_REACHED, resolveSpeakingUsageDisplay, speakingLimitLabel } from '@/lib/aiUsageLimitCopy';
import { withBasePath } from '@/lib/base-path';
import {
  loadSpeakingUsageLocal,
  mergeSpeakingUsageStatus,
  saveSpeakingUsageLocal,
} from '@/lib/speakingUsageStorage';
import { buildClientApiUrl } from '@/utils/clientApiUrl';
import { getSessionUserId } from '@/utils/levelsEstadisticas';
import {
  isExaminerAudioPaused,
  pauseExaminerAudio,
  playExaminerBlob,
  resumeExaminerAudio,
  stopExaminerAudio,
  subscribeExaminerSpeaking,
} from '@/utils/playExaminerAudio';
import { sitePublicPath } from '@/utils/sitePublicPath';

const EMPTY_TURN = '(empty turn)';

function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * A2 Key Speaking with a recorded examiner: each step plays one examiner line, the candidate
 * answers by voice (transcribed by /api/speaking/turn) or in writing, and the next line follows.
 * At the end, Dralo feedback comes from /api/speaking/evaluate, as in B2 Speaking.
 *
 * @param {{
 *   part: ReturnType<typeof import('@/data/a2DraloSpeakingTest1').getA2DraloSpeakingTest1Part>,
 *   lang?: string,
 *   examMode?: boolean,
 * }} props
 */
export default function A2SpeakingPracticeSession({ part, lang = 'en', examMode = false }) {
  const isEn = lang === 'en';
  const steps = part.steps;
  const total = steps.length;
  const localPart = part.partNumber - 12;

  const [stepIndex, setStepIndex] = useState(-1);
  const [answers, setAnswers] = useState([]);
  const [complete, setComplete] = useState(false);
  const [exerciseStarted, setExerciseStarted] = useState(false);
  const [exercisePaused, setExercisePaused] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [playBlocked, setPlayBlocked] = useState(false);
  const [sending, setSending] = useState(false);
  const [typed, setTyped] = useState('');
  const [apiError, setApiError] = useState('');
  const [showQuestion, setShowQuestion] = useState(false);
  const [helpUsed, setHelpUsed] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [examinerSpeaking, setExaminerSpeaking] = useState(false);
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackReport, setFeedbackReport] = useState(null);
  const [feedbackError, setFeedbackError] = useState('');
  const [usageHint, setUsageHint] = useState('');
  const [usageLimit, setUsageLimit] = useState(3);
  const [usageRemaining, setUsageRemaining] = useState(null);
  const [usageUnlimited, setUsageUnlimited] = useState(false);

  const media = useMediaRecorder();
  const aliveRef = useRef(true);
  const answersRef = useRef([]);
  const completeRef = useRef(false);
  const clipsRef = useRef(new Map());
  const playSeqRef = useRef(0);
  const sessionIdRef = useRef(null);
  const sessionPromiseRef = useRef(null);
  const userIdRef = useRef(null);

  const current = stepIndex >= 0 && stepIndex < total ? steps[stepIndex] : null;
  const limitReached = !usageUnlimited && usageRemaining === 0;

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      stopExaminerAudio();
      media.release();
    };
  }, [media.release]);

  useEffect(() => subscribeExaminerSpeaking((state) => setExaminerSpeaking(state.active)), []);

  const applySpeakingUsage = useCallback(
    (status) => {
      const resolved = resolveSpeakingUsageDisplay(status, { lang: isEn ? 'en' : 'es' });
      setUsageUnlimited(resolved.unlimited);
      if (resolved.unlimited) {
        setUsageHint('');
        setUsageRemaining(null);
        return;
      }
      setUsageLimit(resolved.limit);
      setUsageRemaining(resolved.remaining);
      setUsageHint(resolved.hint);
      if (userIdRef.current) {
        saveSpeakingUsageLocal(userIdRef.current, {
          used: resolved.used ?? 0,
          limit: resolved.limit ?? 3,
          atLimit: resolved.atLimit,
        });
      }
    },
    [isEn],
  );

  const refreshUsageHint = useCallback(async () => {
    const status = await fetchAiUsageStatus();
    const local = userIdRef.current ? loadSpeakingUsageLocal(userIdRef.current) : null;
    applySpeakingUsage(mergeSpeakingUsageStatus(status?.speaking, local));
  }, [applySpeakingUsage]);

  useEffect(() => {
    void getSessionUserId().then((id) => {
      userIdRef.current = id;
      if (!id || !aliveRef.current) return;
      const local = loadSpeakingUsageLocal(id);
      if (local && (local.atLimit || (local.used ?? 0) >= (local.limit ?? 3))) {
        applySpeakingUsage(mergeSpeakingUsageStatus(null, local));
      }
      void refreshUsageHint();
    });
  }, [applySpeakingUsage, refreshUsageHint]);

  useEffect(() => {
    if (!media.isRecording) return undefined;
    const t = window.setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [media.isRecording]);

  const loadClip = useCallback((url) => {
    const cache = clipsRef.current;
    if (!cache.has(url)) {
      const request = fetch(sitePublicPath(url)).then((res) => {
        if (!res.ok) throw new Error(`Examiner audio ${res.status}`);
        return res.blob();
      });
      request.catch(() => cache.delete(url));
      cache.set(url, request);
    }
    return cache.get(url);
  }, []);

  useEffect(() => {
    void loadClip(steps[0].audio).catch(() => {});
  }, [loadClip, steps]);

  /** Stops the examiner and invalidates any clip that is still loading. */
  const stopExaminer = useCallback(() => {
    playSeqRef.current += 1;
    stopExaminerAudio();
    setAudioLoading(false);
  }, []);

  const playClip = useCallback(
    async (url) => {
      if (!url) return false;
      const seq = ++playSeqRef.current;
      setApiError('');
      setPlayBlocked(false);
      setExercisePaused(false);
      setAudioLoading(true);
      try {
        const blob = await loadClip(url);
        if (!aliveRef.current || seq !== playSeqRef.current) return false;
        await playExaminerBlob(blob);
        return true;
      } catch (e) {
        if (!aliveRef.current || seq !== playSeqRef.current) return false;
        if (e?.name === 'NotAllowedError') {
          setPlayBlocked(true);
        } else if (e?.name !== 'AbortError') {
          setApiError(
            isEn
              ? 'The examiner audio could not be played. Press Repeat to try again.'
              : 'No se pudo reproducir el audio del examinador. Pulsa Repetir para intentarlo de nuevo.',
          );
        }
        return false;
      } finally {
        if (aliveRef.current && seq === playSeqRef.current) setAudioLoading(false);
      }
    },
    [loadClip, isEn],
  );

  const ensureSession = useCallback(async () => {
    if (sessionIdRef.current) return sessionIdRef.current;
    if (!sessionPromiseRef.current) {
      const request = fetch(buildClientApiUrl('/api/speaking/session'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'EXAM', cefr: 'A2' }),
      }).then(async (res) => {
        const data = res.ok ? await res.json().catch(() => ({})) : {};
        if (!data?.sessionId) {
          throw new Error(
            isEn ? 'Could not start the speaking session.' : 'No se pudo iniciar la sesión de speaking.',
          );
        }
        return data.sessionId;
      });
      request.catch(() => {
        sessionPromiseRef.current = null;
      });
      sessionPromiseRef.current = request;
    }
    const sid = await sessionPromiseRef.current;
    sessionIdRef.current = sid;
    return sid;
  }, [isEn]);

  const getFeedbackWithDralo = useCallback(
    async (list) => {
      const items = list ?? answersRef.current;
      if (!items.length) return;
      setFeedbackError('');
      setFeedbackLoading(true);
      try {
        const sessionId = await ensureSession();
        const res = await fetch(withBasePath('/api/speaking/evaluate'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            sessionId,
            cefr: 'A2',
            mode: 'EXAM',
            combinedTranscript: items.map((a) => a.text).join('\n\n'),
            taskPrompt: part.instructions.join(' '),
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.error === true) {
          const limitHit =
            res.status === 429 ||
            data.code === 'DAILY_LIMIT_REACHED' ||
            data.code === 'LIMIT_CHECK_FAILED';
          if (limitHit) {
            const resolvedLimit = data.limit ?? usageLimit ?? 3;
            applySpeakingUsage(
              data.usage || {
                unlimited: false,
                limit: resolvedLimit,
                used: data.used ?? resolvedLimit,
                remaining: 0,
                atLimit: true,
              },
            );
          }
          throw new Error(
            limitHit
              ? isEn
                ? LIMIT_REACHED.speaking.en
                : LIMIT_REACHED.speaking.es
              : data.message ||
                  (typeof data.error === 'string' ? data.error : null) ||
                  (isEn ? 'Could not generate feedback.' : 'No se pudo generar el feedback.'),
          );
        }
        if (!data.report) {
          throw new Error(isEn ? 'Could not generate feedback.' : 'No se pudo generar el feedback.');
        }
        if (!aliveRef.current) return;
        setFeedbackReport(data.report);
        if (data.usage) applySpeakingUsage(data.usage);
        else await refreshUsageHint();
      } catch (e) {
        if (aliveRef.current) {
          setFeedbackError(e?.message || (isEn ? 'Feedback failed.' : 'Error al obtener feedback.'));
        }
      } finally {
        if (aliveRef.current) setFeedbackLoading(false);
      }
    },
    [ensureSession, part.instructions, usageLimit, applySpeakingUsage, refreshUsageHint, isEn],
  );

  const finishPart = useCallback(
    async (finalAnswers) => {
      if (completeRef.current) return;
      completeRef.current = true;
      setComplete(true);
      setStepIndex(total);
      if (media.isActive) await media.discard();
      void playClip(part.closing.audio);
      if (examMode || !finalAnswers.length) return;
      if (limitReached) {
        setFeedbackError(isEn ? LIMIT_REACHED.speaking.en : LIMIT_REACHED.speaking.es);
        return;
      }
      await getFeedbackWithDralo(finalAnswers);
    },
    [total, media, playClip, part.closing.audio, examMode, limitReached, isEn, getFeedbackWithDralo],
  );

  const goToStep = useCallback(
    async (index) => {
      if (index >= total) {
        await finishPart(answersRef.current);
        return;
      }
      setStepIndex(index);
      setHelpUsed(false);
      setRecordSeconds(0);
      setTyped('');
      const clip = steps[index].audio;
      const following = steps[index + 1]?.audio || part.closing.audio;
      loadClip(clip)
        .then(() => loadClip(following))
        .catch(() => {});
      await playClip(clip);
    },
    [total, finishPart, playClip, steps, part.closing.audio, loadClip],
  );

  const acceptAnswer = useCallback(
    async (step, index, text) => {
      const next = [...answersRef.current, { stepId: step.id, label: step.label, text }];
      answersRef.current = next;
      setAnswers(next);
      await goToStep(index + 1);
    },
    [goToStep],
  );

  const transcribe = useCallback(
    async (blob, step, index) => {
      const sessionId = await ensureSession();
      const form = new FormData();
      form.set('sessionId', sessionId);
      form.set('cefr', 'A2');
      form.set('mode', 'EXAM');
      form.set('prompt', step.examiner);
      form.set('examPartIndex', String(part.examPartIndex));
      form.set('taskContext', `${part.instructions.join(' ')}\nExaminer: ${step.examiner}`);
      form.set('lastAssistantText', step.examiner);
      form.set(
        'assistantHistory',
        JSON.stringify(steps.slice(Math.max(0, index - 7), index + 1).map((s) => s.examiner)),
      );
      form.append('audio', blob, 'capture.webm');
      const res = await fetch(buildClientApiUrl('/api/speaking/turn'), { method: 'POST', body: form });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const detail = typeof err.detail === 'string' ? err.detail.trim() : '';
        throw new Error(
          detail || err.error || (isEn ? 'Speaking turn failed.' : 'Error en el turno de speaking.'),
        );
      }
      const data = await res.json();
      const transcript = String(data?.transcript || '').trim();
      return transcript === EMPTY_TURN ? '' : transcript;
    },
    [ensureSession, part.examPartIndex, part.instructions, steps, isEn],
  );

  const submitVoice = useCallback(
    async (blob) => {
      if (!current) return;
      const step = current;
      const index = stepIndex;
      setSending(true);
      setApiError('');
      try {
        const text = await transcribe(blob, step, index);
        if (!aliveRef.current) return;
        if (!text) {
          setApiError(
            isEn
              ? 'We could not hear your answer. Check your microphone and try again.'
              : 'No hemos podido oír tu respuesta. Revisa el micrófono e inténtalo otra vez.',
          );
          return;
        }
        setSending(false);
        await acceptAnswer(step, index, text);
      } catch (e) {
        if (aliveRef.current) {
          setApiError(e?.message || (isEn ? 'Connection error.' : 'Error de conexión.'));
        }
      } finally {
        if (aliveRef.current) setSending(false);
      }
    },
    [current, stepIndex, transcribe, acceptAnswer, isEn],
  );

  const stopAndSend = useCallback(async () => {
    const blob = await media.stop();
    if (blob?.size) await submitVoice(blob);
  }, [media, submitVoice]);

  useEffect(() => {
    if (!current || !media.isRecording || recordSeconds < current.answer.max) return;
    void stopAndSend();
  }, [current, media.isRecording, recordSeconds, stopAndSend]);

  const onMicClick = async () => {
    if (sending || complete || !current) return;
    if (media.isActive) {
      await stopAndSend();
      return;
    }
    stopExaminer();
    setExercisePaused(false);
    setRecordSeconds(0);
    setApiError('');
    await media.start();
  };

  const onPauseRecording = () => {
    if (media.isPaused) media.resume();
    else media.pause();
  };

  const onRestartRecording = async () => {
    if (sending) return;
    await media.discard();
    setRecordSeconds(0);
    await media.start();
  };

  const submitTyped = async () => {
    const text = typed.trim();
    if (!text || !current || sending || complete) return;
    if (media.isActive) await media.discard();
    stopExaminer();
    setTyped('');
    await acceptAnswer(current, stepIndex, text);
  };

  const handlePlay = () => {
    if (complete || sending) return;
    if (exercisePaused) {
      if (media.isPaused) media.resume();
      if (isExaminerAudioPaused()) resumeExaminerAudio();
      setExercisePaused(false);
      return;
    }
    if (!exerciseStarted) {
      setExerciseStarted(true);
      void goToStep(0);
      return;
    }
    if (current) void playClip(current.audio);
  };

  const handlePause = () => {
    if (!exerciseStarted || sending) return;
    let paused = false;
    if (media.isActive && !media.isPaused) {
      media.pause();
      paused = true;
    }
    if (pauseExaminerAudio()) paused = true;
    if (paused) setExercisePaused(true);
  };

  const handleRepeat = async () => {
    if (!current || sending) return;
    stopExaminer();
    if (media.isActive) await media.discard();
    setRecordSeconds(0);
    void playClip(current.audio);
  };

  const handleNextStep = async () => {
    if (!current || sending) return;
    stopExaminer();
    if (media.isActive) await media.discard();
    await goToStep(stepIndex + 1);
  };

  const handleEasierQuestion = async () => {
    if (!current?.help || sending) return;
    if (media.isActive) await media.discard();
    setRecordSeconds(0);
    setHelpUsed(true);
    void playClip(current.help.audio);
  };

  const targetHint = current
    ? current.answer.target >= 60
      ? isEn
        ? 'Talk for one or two minutes.'
        : 'Habla durante uno o dos minutos.'
      : isEn
        ? `Answer in about ${current.answer.target} seconds.`
        : `Responde en unos ${current.answer.target} segundos.`
    : '';

  const completeMessage =
    localPart === 1
      ? isEn
        ? 'Part 1 complete. When you are ready, continue to Part 2.'
        : 'Parte 1 completada. Cuando quieras, continúa con la Parte 2.'
      : isEn
        ? 'Speaking test complete. Well done!'
        : 'Speaking completado. ¡Buen trabajo!';

  let visualizerStatus;
  if (examinerSpeaking) {
    visualizerStatus = undefined;
  } else if (sending) {
    visualizerStatus = isEn ? 'Listening to your answer…' : 'Escuchando tu respuesta…';
  } else if (playBlocked) {
    visualizerStatus = isEn ? 'Press Play to hear the question' : 'Pulsa Play para escuchar la pregunta';
  } else if (complete) {
    visualizerStatus =
      localPart === 1
        ? isEn
          ? 'Part 1 finished'
          : 'Parte 1 terminada'
        : isEn
          ? 'Speaking test finished'
          : 'Speaking terminado';
  } else if (media.isActive) {
    visualizerStatus = media.isPaused
      ? isEn
        ? 'Recording paused'
        : 'Grabación en pausa'
      : isEn
        ? 'Recording your answer…'
        : 'Grabando tu respuesta…';
  }

  const micHint = sending
    ? isEn
      ? 'Processing…'
      : 'Procesando…'
    : media.isPaused
      ? isEn
        ? 'Paused — resume or repeat'
        : 'En pausa — reanuda o repite'
      : media.isRecording
        ? `${isEn ? 'Recording…' : 'Grabando…'} ${formatClock(recordSeconds)}`
        : complete
          ? ''
          : exerciseStarted
            ? isEn
              ? 'Press to respond'
              : 'Pulsa para responder'
            : isEn
              ? 'Press Play to start'
              : 'Pulsa Play para empezar';

  const inputsDisabled = !exerciseStarted || complete || !current;

  return (
    <div className="levels-b2-speaking-session a2-speaking-session">
      {!usageUnlimited && !examMode ? (
        <p className="levels-b2-writing-panel__alpha-limit levels-b2-speaking-panel__usage">
          {usageHint || speakingLimitLabel(3, { lang: isEn ? 'en' : 'es' })}
        </p>
      ) : null}

      {part.photos?.length ? (
        <figure className="a2-speaking-pictures">
          {part.pictureQuestion ? (
            <figcaption className="a2-speaking-pictures__question">{part.pictureQuestion}</figcaption>
          ) : null}
          <div className="a2-speaking-pictures__grid">
            {part.photos.map((photo) => (
              <div key={photo.id} className="a2-speaking-pictures__item">
                <img src={sitePublicPath(photo.src)} alt={photo.alt} className="a2-speaking-pictures__img" />
              </div>
            ))}
          </div>
        </figure>
      ) : null}

      <div className="levels-b2-speaking-session__workspace">
        <div className="levels-b2-speaking-session__stage">
          <SpeakingExerciseControls
            lang={lang}
            examMode={examMode}
            sessionReady={exerciseStarted && !complete}
            exerciseStarted={exerciseStarted}
            exercisePaused={exercisePaused}
            loading={sending}
            canRepeat={Boolean(current)}
            playDisabled={complete}
            onPlay={handlePlay}
            onPause={handlePause}
            onRepeat={() => void handleRepeat()}
            onNextStep={() => void handleNextStep()}
          />

          {complete ? (
            <p className="levels-b2-speaking-session__part-complete" role="status">
              {completeMessage}
            </p>
          ) : null}

          <ExaminerVoiceVisualizer
            isLoading={audioLoading || sending}
            waitingToStart={!exerciseStarted}
            statusLabel={visualizerStatus}
          />

          {current ? (
            <div className="a2-speaking-session__step">
              <p className="a2-speaking-session__progress">
                <span>{part.phases[current.phase]}</span>
                <span>
                  {isEn
                    ? `Question ${stepIndex + 1} of ${total}`
                    : `Pregunta ${stepIndex + 1} de ${total}`}
                </span>
              </p>
              {!examMode ? (
                <div className="a2-speaking-session__question-actions">
                  <button
                    type="button"
                    className="levels-b2-speaking-session__secondary-btn"
                    onClick={() => setShowQuestion((v) => !v)}
                    aria-expanded={showQuestion}
                  >
                    {showQuestion
                      ? isEn
                        ? 'Hide question'
                        : 'Ocultar pregunta'
                      : isEn
                        ? 'Show question'
                        : 'Ver pregunta'}
                  </button>
                  {current.help ? (
                    <button
                      type="button"
                      className="levels-b2-speaking-session__secondary-btn"
                      onClick={() => void handleEasierQuestion()}
                      disabled={sending}
                    >
                      {isEn ? 'Easier question' : 'Pregunta más fácil'}
                    </button>
                  ) : null}
                </div>
              ) : null}
              {showQuestion && !examMode ? (
                <p className="a2-speaking-session__question">{current.examiner}</p>
              ) : null}
              {showQuestion && helpUsed && current.help ? (
                <p className="a2-speaking-session__help">{current.help.text}</p>
              ) : null}
              <p className="a2-speaking-session__target">{targetHint}</p>
            </div>
          ) : null}

          <div className="levels-b2-speaking-session__mic-row">
            <button
              type="button"
              className={`levels-b2-speaking-session__mic-btn${
                media.isActive ? ' levels-b2-speaking-session__mic-btn--recording' : ''
              }`}
              onClick={() => void onMicClick()}
              disabled={sending || inputsDisabled}
            >
              {media.isActive
                ? isEn
                  ? '■ Stop and send'
                  : '■ Parar y enviar'
                : isEn
                  ? '🎤 Speak'
                  : '🎤 Hablar'}
            </button>
            {media.isActive ? (
              <>
                <button
                  type="button"
                  className="levels-b2-speaking-session__secondary-btn"
                  onClick={onPauseRecording}
                  disabled={sending}
                >
                  {media.isPaused
                    ? isEn
                      ? '▶ Resume'
                      : '▶ Reanudar'
                    : isEn
                      ? '⏸ Pause'
                      : '⏸ Pausar'}
                </button>
                <button
                  type="button"
                  className="levels-b2-speaking-session__secondary-btn"
                  onClick={() => void onRestartRecording()}
                  disabled={sending}
                >
                  {isEn ? '↻ Repeat' : '↻ Repetir'}
                </button>
              </>
            ) : null}
            {micHint ? <span className="levels-b2-speaking-session__mic-hint">{micHint}</span> : null}
          </div>

          <div className="levels-b2-speaking-session__text-row">
            <input
              type="text"
              className="levels-b2-speaking-session__text-input"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
                e.preventDefault();
                void submitTyped();
              }}
              placeholder={isEn ? 'Or type your answer' : 'O escribe tu respuesta'}
              disabled={inputsDisabled}
            />
            <button
              type="button"
              className="levels-b2-speaking-session__text-send"
              disabled={sending || !typed.trim() || inputsDisabled}
              onClick={() => void submitTyped()}
            >
              {isEn ? 'Send text' : 'Enviar texto'}
            </button>
          </div>

          {media.error ? <p className="levels-b2-speaking-session__warn">{media.error}</p> : null}
          {apiError ? <p className="levels-b2-speaking-session__error">{apiError}</p> : null}
        </div>

        <aside
          className="levels-b2-speaking-session__answers-panel"
          aria-label={isEn ? 'Your answers' : 'Tus respuestas'}
        >
          <div className="levels-b2-speaking-session__responses levels-b2-speaking-session__responses--panel">
            <p className="levels-b2-speaking-session__responses-title">
              {isEn ? 'Your answers' : 'Tus respuestas'}
              <span className="levels-b2-speaking-session__responses-count">
                {' '}
                ({answers.length}/{total})
              </span>
            </p>
            {answers.length > 0 ? (
              answers.map((a) => (
                <div key={a.stepId} className="a2-speaking-session__answer">
                  <p className="a2-speaking-session__answer-question">{a.label}</p>
                  <p className="levels-b2-speaking-session__response-line">{a.text}</p>
                </div>
              ))
            ) : (
              <p className="levels-b2-speaking-session__responses-empty">
                {isEn
                  ? 'Your answers will appear here as you respond.'
                  : 'Tus respuestas aparecerán aquí conforme respondas.'}
              </p>
            )}
          </div>

          {answers.length > 0 && !examMode ? (
            <>
              <div className="levels-b2-writing-panel__actions levels-b2-speaking-panel__actions">
                <button
                  type="button"
                  className="levels-b2-writing-panel__submit"
                  onClick={() => void getFeedbackWithDralo()}
                  disabled={feedbackLoading || limitReached || (complete && Boolean(feedbackReport))}
                >
                  {feedbackLoading
                    ? isEn
                      ? 'Getting feedback…'
                      : 'Generando feedback…'
                    : limitReached
                      ? isEn
                        ? 'Daily limit reached'
                        : 'Límite diario alcanzado'
                      : isEn
                        ? 'Get feedback with Dralo'
                        : 'Feedback con Dralo'}
                </button>
              </div>
              {feedbackLoading ? (
                <DraloThinking
                  lang={lang}
                  size={110}
                  label={isEn ? 'Dralo is reviewing your answers' : 'Dralo está revisando tus respuestas'}
                />
              ) : null}
              {feedbackError ? (
                <p className="levels-b2-writing-panel__error" role="alert">
                  {feedbackError}
                </p>
              ) : null}
            </>
          ) : null}
        </aside>
      </div>

      {feedbackReport ? (
        <div className="levels-b2-speaking-session__feedback-panel">
          <FeedbackCards report={feedbackReport} />
        </div>
      ) : null}
    </div>
  );
}
