/**
 * Local full-flow evaluation. persist is false. No Supabase client is created.
 * On a v3 failure, the legacy corrector is called once, matching the live fallback,
 * without recording usage.
 *
 * Usage:
 *   node --experimental-strip-types --no-warnings --loader ./scripts/alias-loader.mjs scripts/evaluate-writing-v3-flow.mjs --label=baseline
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import OpenAI from 'openai';
import { loadEnvLocal } from './load-env-local.mjs';
import { GOLDEN_CASES } from '../src/features/writing/calibration/golden-cases.ts';
import { runWritingEngine } from '../src/features/writing/services/orchestration/writing-engine.service.ts';
import { buildFeedbackViewModel } from '../src/features/writing/ui/feedback-view-model.ts';
import { evaluateCambridgeEssay } from '../src/lib/cambridgeEssayFeedback.js';
import { WRITING_V3_BETA_MODEL_CONFIG } from '../src/features/writing/config/writing-v3-flags.ts';

loadEnvLocal();

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const labelArg = process.argv.find((arg) => arg.startsWith('--label='));
const label = labelArg ? labelArg.slice('--label='.length) : '';
if (!label) {
  console.error('Pass --label=baseline or --label=candidate');
  process.exit(1);
}

const OUT_DIR = path.join(ROOT, 'docs', 'writing-v3', 'calibration', `eval-2026-12-21-${label}`);
fs.mkdirSync(OUT_DIR, { recursive: true });

const PART1 = new Set(['essay']);

const OMISSION = {
  case_id: 'OMIT-01',
  label: 'Part 1 essay omitting shops and own idea',
  task_type: 'essay',
  task_prompt: `In your English class you have been talking about city transport. Now, your English teacher has asked you to write an essay.

Write an essay using all the notes and giving reasons for your point of view.

Some people say that cars should be banned from city centres. Do you agree?

Notes
Write about:
1. pollution
2. shops and businesses
3. .................... (your own idea)`,
  candidate_response:
    'I agree that cars should be banned from city centres. Traffic makes the air dirty and people get ill. If cars stay outside the centre, the streets will be quieter and safer for children walking to school. Pollution is the main reason I support the ban. Buses can still bring people into town, so nobody needs a private car on the high street.',
  expected_marks: null,
};

function partNumber(taskType) {
  return PART1.has(taskType) ? 8 : 9;
}

function marksFromAssessment(result) {
  const criteria = result.assessment?.assessment_record?.criteria;
  if (!criteria) return null;
  return {
    content: criteria.content.mark,
    communicative_achievement: criteria.communicative_achievement.mark,
    organisation: criteria.organisation.mark,
    language: criteria.language.mark,
    raw_total: result.assessment.assessment_record.raw_total,
  };
}

function summariseFeedback(result) {
  if (!result.ok || !result.feedback_payload) return null;
  const view = buildFeedbackViewModel({
    candidate_response: result.candidate_response,
    feedback_payload: result.feedback_payload,
  });
  const shown = result.feedback_payload.global_result;
  const assessment = marksFromAssessment(result);
  const feedbackMarks = {
    content: shown.criteria.content,
    communicative_achievement: shown.criteria.communicative_achievement,
    organisation: shown.criteria.organisation,
    language: shown.criteria.language,
    raw_total: shown.raw_total,
  };
  return {
    marks_match: JSON.stringify(assessment) === JSON.stringify(feedbackMarks),
    feedback_marks: feedbackMarks,
    criteria: view.criteria.map((row) => ({
      key: row.key,
      mark: row.mark,
      summary: row.summary,
      what_limited: row.expanded.what_limited_the_band,
      next_focus: row.expanded.next_focus,
    })),
    content_highlights: (result.feedback_payload.annotations || [])
      .filter((annotation) => annotation.category_key === 'content')
      .map((annotation) => annotation.original_text),
  };
}

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const cases = [
  ...GOLDEN_CASES.map((goldenCase) => ({
    case_id: goldenCase.case_id,
    label: goldenCase.label,
    task_type: goldenCase.task_type,
    task_prompt: goldenCase.task_prompt,
    candidate_response: goldenCase.candidate_response,
    expected_marks: goldenCase.expected_marks,
  })),
  OMISSION,
];

const summary = [];

for (const item of cases) {
  const rawResponses = [];
  const originalCreate = openai.chat.completions.create.bind(openai.chat.completions);
  openai.chat.completions.create = async (body, options) => {
    const completion = await originalCreate(body, options);
    rawResponses.push({
      model: completion.model ?? null,
      content: completion.choices?.[0]?.message?.content ?? '',
    });
    return completion;
  };

  console.log(`Running ${item.case_id}…`);
  const started = Date.now();
  let v3;
  try {
    v3 = await runWritingEngine(
      {
        persist: false,
        user_id: 'local-eval',
        candidate_response: item.candidate_response,
        structured_exam_context: item.task_prompt,
        writing_type: item.task_type,
        task_type: item.task_type,
        parte_numero: partNumber(item.task_type),
        submission_source: 'skill_practice',
      },
      { openai, repository: null },
    );
  } catch (error) {
    v3 = {
      ok: false,
      engine: 'v3',
      error: error instanceof Error ? error.message : String(error),
      code: 'RUNNER_EXCEPTION',
      validation_status: null,
      persisted: false,
    };
  }
  openai.chat.completions.create = originalCreate;

  let learner = {
    outcome: 'none',
    engine: null,
    marks: null,
    reason: v3.error || v3.code || 'v3 failed',
  };
  let legacy = null;

  if (v3.ok) {
    learner = {
      outcome: 'v3_feedback',
      engine: 'v3',
      marks: v3.scores,
      reason: null,
    };
  } else {
    legacy = await evaluateCambridgeEssay({
      essay: item.candidate_response,
      level: 'b2',
      structuredExamContext: item.task_prompt,
      wordMin: 140,
      wordMax: 190,
    });
    if (legacy.ok) {
      learner = {
        outcome: 'legacy_fallback',
        engine: 'legacy',
        marks: legacy.scores,
        reason: v3.error || v3.code || 'v3 failed',
      };
    } else {
      learner = {
        outcome: 'none',
        engine: null,
        marks: null,
        reason: `${v3.error || v3.code || 'v3 failed'}; legacy: ${legacy.error || 'failed'}`,
      };
    }
  }

  const record = {
    label,
    case_id: item.case_id,
    task_type: item.task_type,
    part: partNumber(item.task_type),
    model_config: WRITING_V3_BETA_MODEL_CONFIG,
    expected_marks: item.expected_marks,
    latency_ms: Date.now() - started,
    persisted: v3.persisted === true,
    v3: {
      ok: v3.ok === true,
      code: v3.code ?? null,
      error: v3.error ?? null,
      validation_status: v3.validation_status ?? null,
      scores: v3.scores ?? null,
      assessment_marks: marksFromAssessment(v3),
      retries: Array.isArray(v3.usage) ? v3.usage.filter((row) => row.retry).length : null,
      usage: v3.usage ?? [],
    },
    feedback: summariseFeedback(v3),
    learner,
    legacy_ok: legacy ? legacy.ok === true : null,
    raw_responses: rawResponses,
  };

  fs.writeFileSync(path.join(OUT_DIR, `${item.case_id}.json`), JSON.stringify(record, null, 2));
  summary.push({
    case_id: item.case_id,
    expected_marks: item.expected_marks,
    assessment_marks: record.v3.assessment_marks,
    v3_ok: record.v3.ok,
    v3_error: record.v3.error,
    learner_outcome: learner.outcome,
    learner_marks: learner.marks,
    marks_match: record.feedback?.marks_match ?? null,
    retries: record.v3.retries,
  });
  console.log(
    `  ${item.case_id}: v3=${record.v3.ok ? 'ok' : 'fail'} learner=${learner.outcome} marks=${JSON.stringify(record.v3.assessment_marks)}`,
  );
}

fs.writeFileSync(
  path.join(OUT_DIR, 'summary.json'),
  JSON.stringify(
    {
      label,
      generated_at: new Date().toISOString(),
      model_config: WRITING_V3_BETA_MODEL_CONFIG,
      persist: false,
      cases: summary,
    },
    null,
    2,
  ),
);
console.log(`Wrote ${OUT_DIR}`);
