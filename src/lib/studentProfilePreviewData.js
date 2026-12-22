import { MASTERY_IMAGES, rankForScore } from '@/lib/learningItemResults/mastery';

const PREVIEW_NOW = '2026-12-20T12:00:00.000Z';

function paperAttempts(examId, section, percentages) {
  const parentAttemptId = `${examId}-paper`;
  return [
    {
      id: `${examId}-full`,
      attempt_id: parentAttemptId,
      activity_type: 'full_paper',
      resource_key: `exam:${examId}:paper:${section}:source:exam_mode`,
      level_slug: 'b2',
      section,
      exam_id: examId,
      score_source: 'exam_mode',
      points_awarded: percentages.reduce((sum, value) => sum + value, 0),
      points_max: percentages.length * 100,
      score_status: 'final',
      completed_at: PREVIEW_NOW,
      title: section === 'listening' ? 'Listening' : 'Reading & Use of English',
    },
    ...percentages.map((percentage, index) => ({
      id: `${examId}-part-${index + 1}`,
      attempt_id: `${examId}-part-${index + 1}`,
      parent_attempt_id: parentAttemptId,
      activity_type: 'paper_part',
      resource_key: `exam:${examId}:part:${index + 1}:source:exam_mode`,
      level_slug: 'b2',
      section,
      exam_id: examId,
      part_number: index + 1,
      score_source: 'exam_mode',
      points_awarded: percentage,
      points_max: 100,
      score_status: 'final',
      completed_at: PREVIEW_NOW,
    })),
  ];
}

export const STUDENT_PROFILE_PREVIEW_DATA = {
  examNames: {
    'reading-exam-1': 'Reading & Use of English',
    'reading-exam-2': 'Reading & Use of English',
    'listening-exam-12': 'Listening',
    'writing-exam-8': 'Writing',
  },
  storedAttempts: [
    ...paperAttempts('reading-exam-1', 'reading', [80, 80, 80, 80, 80, 80, 76]),
    ...paperAttempts('reading-exam-2', 'reading', [72, 72, 72, 72, 72, 72, 70]),
    ...paperAttempts('listening-exam-12', 'listening', [24, 24, 24, 24]),
    {
      id: 'reading-part-4',
      attempt_id: 'reading-part-4',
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
      completed_at: '2026-12-20T12:00:00.000Z',
      title: 'Reading & Use of English',
    },
    {
      id: 'writing-part-2',
      attempt_id: 'writing-part-2',
      activity_type: 'standalone_part',
      resource_key: 'exam:writing-exam-8:part:2:source:skill_practice',
      level_slug: 'b2',
      section: 'writing',
      exam_id: 'writing-exam-8',
      part_number: 2,
      score_source: 'skill_practice',
      points_awarded: 14,
      points_max: 20,
      score_status: 'final',
      completed_at: '2026-12-18T12:00:00.000Z',
      title: 'Writing',
    },
    {
      id: 'reading-part-1',
      attempt_id: 'reading-part-1',
      activity_type: 'standalone_part',
      resource_key: 'exam:reading-exam-1:part:1:source:skill_practice',
      level_slug: 'b2',
      section: 'reading',
      exam_id: 'reading-exam-1',
      part_number: 1,
      score_source: 'skill_practice',
      points_awarded: 6,
      points_max: 8,
      score_status: 'final',
      completed_at: '2026-12-16T12:00:00.000Z',
      title: 'Reading & Use of English',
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
};

export function previewMasteryFromQuery(value) {
  const rank = String(value || '').trim().toLowerCase();
  if (!MASTERY_IMAGES[rank]) {
    return {
      status: 'building',
      score: null,
      displayScore: null,
      rank: null,
      rankLabel: null,
      imagePath: null,
    };
  }
  const score = rank === 'champion' ? 90 : rank === 'strategist' ? 78 : rank === 'adventurer' ? 60 : 40;
  const level = rankForScore(score);
  return {
    status: 'ready',
    score,
    displayScore: score,
    rank: level.rank,
    rankLabel: level.rankLabel,
    imagePath: MASTERY_IMAGES[level.rank],
  };
}
