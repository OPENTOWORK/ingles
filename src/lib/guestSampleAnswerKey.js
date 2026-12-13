import { createClient } from '@supabase/supabase-js';
import { FREE_SAMPLE } from '@/lib/guestExerciseAccess';
import { groupRuoeQuestions } from '@/lib/b2RuoeExerciseGroup';
import { getSupabaseAnonKey, getSupabaseUrl } from '@/lib/supabaseEnv';
import { getCachedB2Level } from '@/utils/b2LevelCache';
import { resolveB2ExamenId } from '@/utils/b2ResolveExam';

/** Clave de la muestra, sin enunciados. Se queda en memoria del proceso. */
let cached = null;
let inflight = null;

function publicClient() {
  return createClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

async function fetchGuestSampleAnswerKey() {
  const supabase = publicClient();
  const { data: levelData, error: levelError } = await getCachedB2Level(supabase);
  if (levelError || !levelData?.id) {
    throw new Error('level');
  }

  const { examenId, error: examError } = await resolveB2ExamenId(supabase, levelData.id, {
    slot: FREE_SAMPLE.exam,
  });
  if (examError || !examenId) {
    throw new Error('exam');
  }

  let questionsRes = await supabase
    .from('levels_preguntas')
    .select('id, parte_id')
    .eq('examen_id', examenId)
    .eq('level_id', levelData.id);
  if (questionsRes.error) throw questionsRes.error;
  if (!questionsRes.data?.length) {
    questionsRes = await supabase
      .from('levels_preguntas')
      .select('id, parte_id')
      .eq('examen_id', examenId);
    if (questionsRes.error) throw questionsRes.error;
  }

  const questions = questionsRes.data || [];
  const partIds = [...new Set(questions.map((question) => question.parte_id).filter(Boolean))];
  if (!partIds.length) return { questions: [] };

  const partsRes = await supabase
    .from('levels_partes')
    .select('id, nombre_parte')
    .in('id', partIds);
  if (partsRes.error) throw partsRes.error;

  const partRows = groupRuoeQuestions(questions, partsRes.data || [], [], [], FREE_SAMPLE.part);
  const preguntaIds = partRows.flatMap((part) => (part.questions || []).map((question) => question.preguntaId));
  if (!preguntaIds.length) return { questions: [] };

  const answersRes = await supabase
    .from('levels_respuestas')
    .select('id, pregunta_id, respuesta, correcta')
    .in('pregunta_id', preguntaIds);
  if (answersRes.error) throw answersRes.error;

  const byQuestion = {};
  for (const row of answersRes.data || []) {
    const id = row?.pregunta_id;
    if (!id) continue;
    if (!byQuestion[id]) byQuestion[id] = [];
    byQuestion[id].push(row);
  }

  return {
    questions: preguntaIds.map((preguntaId) => ({
      preguntaId,
      respuestas: byQuestion[preguntaId] || [],
    })),
  };
}

/** Respuestas de la Parte 1 del examen de muestra. No incluye el texto del ejercicio. */
export function loadGuestSampleAnswerKey() {
  if (cached) return Promise.resolve(cached);
  if (!inflight) {
    inflight = fetchGuestSampleAnswerKey()
      .then((value) => {
        if (value.questions.some((question) => question.respuestas.length)) {
          cached = value;
        }
        return value;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}
