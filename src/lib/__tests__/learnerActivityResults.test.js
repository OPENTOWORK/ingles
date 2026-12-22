import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildExamStatisticsModel,
  buildOverviewModel,
  madridMonthRange,
  normaliseLearnerActivities,
  paginateHistory,
  scoreFromPuntuacionRow,
} from '@/lib/learnerActivityResults';

const examNames = {
  'reading-exam-1': 'Examen 1 B2',
  'reading-exam-2': 'Examen 2 B2',
  'reading-exam-3': 'Examen 3 B2',
  'writing-exam-8': 'Examen 8 B2',
};

function readingPaperParts(examId, percentages, createdAt) {
  return percentages.map((percentage, index) => ({
    id: `${examId}-part-${index + 1}`,
    examen_id: examId,
    parte_numero: index + 1,
    puntuacion: percentage,
    correctas: percentage === 0 ? 0 : 4,
    total_preguntas: 8,
    created_at: createdAt,
    score_source: 'exam_mode',
    scoring_version: 1,
    descripcion: '',
  }));
}

describe('learner activity scoring', () => {
  it('uses awarded points instead of a pass stored as 100%', () => {
    const score = scoreFromPuntuacionRow({
      puntuacion: 100,
      correctas: 14,
      total_preguntas: 20,
      scoring_version: 1,
    });
    assert.equal(score.awarded, 14);
    assert.equal(score.max, 20);
    assert.equal(score.status, 'final');
  });

  it('keeps a real zero and drops a missing score', () => {
    assert.equal(scoreFromPuntuacionRow({ correctas: 0, total_preguntas: 8 }).awarded, 0);
    assert.equal(scoreFromPuntuacionRow({ puntuacion: null, correctas: null, total_preguntas: null }).status, 'missing');
  });
});

describe('overview and exam statistics share one cohort', () => {
  it('averages full Reading papers at 80% and 0% and ignores a missing final score in the mean', () => {
    const storedAttempts = [
      {
        id: 'paper-80',
        attempt_id: '11111111-1111-4111-8111-111111111111',
        activity_type: 'full_paper',
        resource_key: 'exam:reading-exam-1:paper:reading:source:exam_mode',
        level_slug: 'b2',
        section: 'reading',
        exam_id: 'reading-exam-1',
        score_source: 'exam_mode',
        points_awarded: 56,
        points_max: 70,
        score_status: 'final',
        completed_at: '2026-12-10T12:00:00.000Z',
      },
      {
        id: 'paper-0',
        attempt_id: '22222222-2222-4222-8222-222222222222',
        activity_type: 'full_paper',
        resource_key: 'exam:reading-exam-2:paper:reading:source:exam_mode',
        level_slug: 'b2',
        section: 'reading',
        exam_id: 'reading-exam-2',
        score_source: 'exam_mode',
        points_awarded: 0,
        points_max: 70,
        score_status: 'final',
        completed_at: '2026-12-11T12:00:00.000Z',
      },
      {
        id: 'paper-missing',
        attempt_id: '33333333-3333-4333-8333-333333333333',
        activity_type: 'full_paper',
        resource_key: 'exam:reading-exam-3:paper:reading:source:exam_mode',
        level_slug: 'b2',
        section: 'reading',
        exam_id: 'reading-exam-3',
        score_source: 'exam_mode',
        points_awarded: null,
        points_max: null,
        score_status: 'missing',
        completed_at: '2026-12-12T12:00:00.000Z',
      },
    ];

    const normalised = normaliseLearnerActivities({ storedAttempts, examNames });
    const overview = buildOverviewModel(normalised, { levelFilter: 'b2', now: new Date('2026-12-21T12:00:00.000Z') });
    const stats = buildExamStatisticsModel(normalised, {
      levelFilter: 'b2',
      period: 'all',
      activityScope: 'full_papers',
    });

    assert.equal(overview.examsCompleted, 3);
    assert.equal(overview.readingCompletedPapers, 3);
    assert.equal(overview.readingScoredPapers, 2);
    assert.equal(Math.round(overview.readingAverage), 40);
    assert.equal(stats.sections.reading.completedAttempts, 3);
    assert.equal(stats.sections.reading.scoredAttempts, 2);
    assert.equal(Math.round(stats.sections.reading.averageScore), 40);
    assert.equal(Math.round(stats.sections.reading.bestScore), 80);
    assert.equal(overview.readingAverage, stats.sections.reading.averageScore);
  });

  it('counts a standalone Writing 14/20 once even when a statistics row exists', () => {
    const normalised = normaliseLearnerActivities({
      examNames,
      puntuaciones: [
        {
          id: 'writing-14',
          examen_id: 'writing-exam-8',
          parte_numero: 8,
          puntuacion: 100,
          correctas: 14,
          total_preguntas: 20,
          created_at: '2026-12-18T12:00:00.000Z',
          score_source: 'skill_practice',
          scoring_version: 1,
        },
      ],
      estadisticas: [
        {
          intentos_completados: 1,
          respuestas_evaluadas: 0,
          ultimo_porcentaje: null,
        },
      ],
    });
    const stats = buildExamStatisticsModel(normalised, {
      levelFilter: 'b2',
      period: 'all',
      activityScope: 'standalone',
    });
    const overview = buildOverviewModel(normalised, {
      levelFilter: 'b2',
      now: new Date('2026-12-21T12:00:00.000Z'),
    });

    assert.equal(stats.sections.writing.completedAttempts, 1);
    assert.equal(stats.sections.writing.scoredAttempts, 1);
    assert.equal(Math.round(stats.sections.writing.averageScore), 70);
    assert.equal(overview.examsCompleted, 0);
    assert.equal(overview.practiceExamParts, 1);
    assert.equal(stats.history[0].pointsAwarded, 14);
    assert.equal(stats.history[0].pointsMax, 20);
  });

  it('keeps a full paper as one completion and leaves child parts in the breakdown', () => {
    const storedAttempts = [
      {
        id: 'paper-1',
        attempt_id: '99999999-9999-4999-8999-999999999999',
        activity_type: 'full_paper',
        resource_key: 'exam:reading-exam-1:paper:reading:source:exam_mode',
        level_slug: 'b2',
        section: 'reading',
        exam_id: 'reading-exam-1',
        score_source: 'exam_mode',
        points_awarded: 56,
        points_max: 70,
        score_status: 'final',
        completed_at: '2026-12-20T12:00:00.000Z',
      },
      ...readingPaperParts('reading-exam-1', [80, 80, 80, 80, 80, 80, 80], '2026-12-20T12:00:00.000Z').map((row, index) => ({
        id: `paper-part-${index + 1}`,
        attempt_id: `aaaaaaa${index}-aaaa-4aaa-8aaa-aaaaaaaaaaa${index}`,
        parent_attempt_id: '99999999-9999-4999-8999-999999999999',
        activity_type: 'paper_part',
        resource_key: `exam:reading-exam-1:part:${index + 1}:source:exam_mode`,
        level_slug: 'b2',
        section: 'reading',
        exam_id: 'reading-exam-1',
        part_number: index + 1,
        score_source: 'exam_mode',
        points_awarded: 8,
        points_max: 10,
        score_status: 'final',
        completed_at: row.created_at,
      })),
    ];
    const normalised = normaliseLearnerActivities({ storedAttempts, examNames });
    const overview = buildOverviewModel(normalised, { levelFilter: 'b2' });
    const papers = buildExamStatisticsModel(normalised, {
      levelFilter: 'b2',
      activityScope: 'full_papers',
    });
    const standalone = buildExamStatisticsModel(normalised, {
      levelFilter: 'b2',
      activityScope: 'standalone',
    });

    assert.equal(overview.examsCompleted, 1);
    assert.equal(overview.recent.length, 1);
    assert.equal(overview.recent[0].activityType, 'full_paper');
    assert.equal(overview.recent[0].examSlot, 1);
    assert.equal(papers.sections.reading.completedAttempts, 1);
    assert.equal(papers.partsBySection.reading.length, 7);
    assert.equal(standalone.sections.reading.completedAttempts, 0);
  });

  it('lists each completed paper, part and Training exercise as its own recent row', () => {
    const normalised = normaliseLearnerActivities({
      examNames,
      storedAttempts: [
        {
          id: 'paper-1',
          attempt_id: '99999999-9999-4999-8999-999999999999',
          activity_type: 'full_paper',
          resource_key: 'exam:reading-exam-1:paper:reading:source:exam_mode',
          level_slug: 'b2',
          section: 'reading',
          exam_id: 'reading-exam-1',
          score_source: 'exam_mode',
          points_awarded: 56,
          points_max: 70,
          score_status: 'final',
          completed_at: '2026-12-20T12:00:00.000Z',
        },
        {
          id: 'reading-part-4',
          attempt_id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
          activity_type: 'standalone_part',
          resource_key: 'exam:reading-exam-2:part:4:source:skill_practice',
          level_slug: 'b2',
          section: 'reading',
          exam_id: 'reading-exam-2',
          part_number: 4,
          score_source: 'skill_practice',
          points_awarded: 4,
          points_max: 6,
          score_status: 'final',
          completed_at: '2026-12-19T12:00:00.000Z',
        },
      ],
      completions: [
        {
          id: 'training-nouns',
          source: 'training',
          attempt_id: 'training-nouns',
          resource_key: 'exercise:nouns',
          completed_at: '2026-12-18T12:00:00.000Z',
          title: 'Training · Nouns',
        },
      ],
      itemResults: [
        {
          source: 'training',
          attempt_id: 'training-nouns',
          points_awarded: 7,
          points_max: 8,
        },
      ],
    });
    const overview = buildOverviewModel(normalised, { levelFilter: 'b2' });
    assert.equal(overview.recent.length, 3);
    assert.deepEqual(
      overview.recent.map((item) => item.activityType),
      ['full_paper', 'standalone_part', 'training'],
    );
    assert.equal(overview.recent[0].examSlot, 1);
    assert.equal(overview.recent[1].partNumber, 4);
    assert.equal(overview.recent[1].examSlot, 2);
    assert.equal(overview.recent[2].pointsAwarded, 7);
    assert.equal(overview.recent[2].title, 'Training · Nouns');
  });

  it('does not turn separately completed parts into a full-paper completion', () => {
    const normalised = normaliseLearnerActivities({
      examNames,
      puntuaciones: readingPaperParts('reading-exam-1', [80, 80, 80, 80, 80, 80, 80], '2026-12-20T12:00:00.000Z'),
    });
    const overview = buildOverviewModel(normalised, { levelFilter: 'b2' });
    const papers = buildExamStatisticsModel(normalised, {
      levelFilter: 'b2',
      activityScope: 'full_papers',
    });
    assert.equal(overview.examsCompleted, 0);
    assert.equal(papers.sections.reading.completedAttempts, 0);
    assert.equal(normalised.paperParts.length, 7);
  });

  it('keeps earlier legacy history when the first stored attempt is a different part', () => {
    const normalised = normaliseLearnerActivities({
      examNames,
      puntuaciones: [
        {
          id: 'legacy-part-1',
          examen_id: 'reading-exam-1',
          parte_numero: 1,
          puntuacion: 80,
          correctas: 6,
          total_preguntas: 8,
          created_at: '2026-12-01T12:00:00.000Z',
          score_source: 'skill_practice',
        },
      ],
      storedAttempts: [
        {
          id: 'new-part-4',
          attempt_id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
          activity_type: 'standalone_part',
          resource_key: 'exam:reading-exam-2:part:4:source:skill_practice',
          level_slug: 'b2',
          section: 'reading',
          exam_id: 'reading-exam-2',
          part_number: 4,
          score_source: 'skill_practice',
          points_awarded: 4,
          points_max: 6,
          score_status: 'final',
          completed_at: '2026-12-21T12:00:00.000Z',
        },
      ],
    });
    const stats = buildExamStatisticsModel(normalised, { activityScope: 'standalone' });
    assert.equal(stats.sections.reading.completedAttempts, 2);
  });

  it('keeps a preserved previous score when the first stored write is a same-part retake', () => {
    const normalised = normaliseLearnerActivities({
      examNames,
      puntuaciones: [
        {
          id: 'legacy-part-4',
          examen_id: 'reading-exam-1',
          parte_numero: 4,
          puntuacion: 67,
          correctas: 4,
          total_preguntas: 6,
          created_at: '2026-12-21T13:00:00.000Z',
          score_source: 'skill_practice',
        },
      ],
      storedAttempts: [
        {
          id: 'preserved',
          attempt_id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
          activity_type: 'standalone_part',
          resource_key: 'exam:reading-exam-1:part:4:source:skill_practice',
          level_slug: 'b2',
          section: 'reading',
          exam_id: 'reading-exam-1',
          part_number: 4,
          score_source: 'skill_practice',
          points_awarded: 4,
          points_max: 6,
          score_status: 'final',
          completed_at: '2026-12-10T12:00:00.000Z',
        },
        {
          id: 'retake',
          attempt_id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
          activity_type: 'standalone_part',
          resource_key: 'exam:reading-exam-1:part:4:source:skill_practice',
          level_slug: 'b2',
          section: 'reading',
          exam_id: 'reading-exam-1',
          part_number: 4,
          score_source: 'skill_practice',
          points_awarded: 4,
          points_max: 6,
          score_status: 'final',
          completed_at: '2026-12-21T13:00:00.000Z',
        },
      ],
    });
    const stats = buildExamStatisticsModel(normalised, { activityScope: 'standalone' });
    assert.equal(stats.sections.reading.completedAttempts, 2);
    assert.equal(stats.history.length, 2);
  });

  it('counts same-score retakes separately and ignores a duplicate write of the same attempt', () => {
    const storedAttempts = [
      {
        id: 'a1',
        attempt_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        activity_type: 'standalone_part',
        resource_key: 'exam:reading-exam-1:part:4:source:skill_practice',
        level_slug: 'b2',
        section: 'reading',
        exam_id: 'reading-exam-1',
        part_number: 4,
        score_source: 'skill_practice',
        points_awarded: 4,
        points_max: 6,
        score_status: 'final',
        completed_at: '2026-12-20T10:00:00.000Z',
      },
      {
        id: 'a1-dup',
        attempt_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        activity_type: 'standalone_part',
        resource_key: 'exam:reading-exam-1:part:4:source:skill_practice',
        level_slug: 'b2',
        section: 'reading',
        exam_id: 'reading-exam-1',
        part_number: 4,
        score_source: 'skill_practice',
        points_awarded: 4,
        points_max: 6,
        score_status: 'final',
        completed_at: '2026-12-20T10:00:01.000Z',
      },
      {
        id: 'a2',
        attempt_id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
        activity_type: 'standalone_part',
        resource_key: 'exam:reading-exam-1:part:4:source:skill_practice',
        level_slug: 'b2',
        section: 'reading',
        exam_id: 'reading-exam-1',
        part_number: 4,
        score_source: 'skill_practice',
        points_awarded: 4,
        points_max: 6,
        score_status: 'final',
        completed_at: '2026-12-20T11:00:00.000Z',
      },
    ];
    const stats = buildExamStatisticsModel(normaliseLearnerActivities({ storedAttempts, examNames }), {
      activityScope: 'standalone',
    });
    assert.equal(stats.sections.reading.completedAttempts, 2);
    assert.equal(stats.history.length, 2);
  });

  it('keeps Training in monthly practice and out of Exam Statistics', () => {
    const normalised = normaliseLearnerActivities({
      completions: [
        {
          id: 't1',
          source: 'training',
          attempt_id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
          resource_key: 'exercise:nouns',
          completed_at: '2026-12-18T12:00:00.000Z',
        },
      ],
      itemResults: [
        {
          source: 'training',
          attempt_id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
          points_awarded: 7,
          points_max: 8,
        },
      ],
    });
    const overview = buildOverviewModel(normalised, { now: new Date('2026-12-21T12:00:00.000Z') });
    const stats = buildExamStatisticsModel(normalised, { activityScope: 'standalone' });
    assert.equal(overview.practiceTraining, 1);
    assert.equal(overview.practiceThisMonth, 1);
    assert.equal(stats.history.length, 0);
    assert.equal(stats.sections.reading.completedAttempts, 0);
  });

  it('does not treat a missing section score as zero', () => {
    const stats = buildExamStatisticsModel(normaliseLearnerActivities({}), { activityScope: 'standalone' });
    assert.equal(stats.sections.listening.completedAttempts, 0);
    assert.equal(stats.sections.listening.averageScore, null);
    assert.equal(stats.sections.listening.bestScore, null);
    assert.equal(stats.sections.speaking.status, 'empty');
  });

  it('paginates history without changing the cohort totals', () => {
    const storedAttempts = Array.from({ length: 25 }, (_, index) => ({
      id: `row-${index}`,
      attempt_id: `dddddddd-dddd-4ddd-8ddd-${String(index).padStart(12, '0')}`,
      activity_type: 'standalone_part',
      resource_key: `exam:reading-exam-1:part:1:source:skill_practice:${index}`,
      level_slug: 'b2',
      section: 'reading',
      exam_id: 'reading-exam-1',
      part_number: 1,
      score_source: 'skill_practice',
      points_awarded: 8,
      points_max: 8,
      score_status: 'final',
      completed_at: `2026-11-${String((index % 28) + 1).padStart(2, '0')}T12:00:00.000Z`,
    }));
    const stats = buildExamStatisticsModel(normaliseLearnerActivities({ storedAttempts, examNames }), {
      activityScope: 'standalone',
    });
    const page = paginateHistory(stats.history, { offset: 0, limit: 20 });
    assert.equal(stats.sections.reading.completedAttempts, 25);
    assert.equal(page.rows.length, 20);
    assert.equal(page.total, 25);
    assert.equal(page.nextOffset, 20);
  });

  it('uses a Madrid month window that starts on the first and ends at the next month', () => {
    const range = madridMonthRange(new Date('2026-12-21T12:00:00.000Z'));
    assert.equal(range.startKey, '2026-12-01');
    assert.equal(range.endKey, '2027-01-01');
    assert.equal(range.contains('2026-11-30T22:30:00.000Z'), false);
    assert.equal(range.contains('2026-12-01T00:30:00.000Z'), true);
  });
});
