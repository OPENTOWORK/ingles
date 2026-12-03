/**
 * Exam mode always hides corrections. In skill practice, Instant feedback on
 * shows them as the student answers; off waits for Check.
 */
export function resolvePracticeHideFeedback({
  hideFeedback = false,
  answersRevealed = false,
  skillPracticeMode = false,
  instantFeedback = false,
}) {
  if (hideFeedback) return true;
  if (skillPracticeMode && instantFeedback) return false;
  return skillPracticeMode && !answersRevealed;
}

export function shouldShowCheckAnswersButton({
  skillPracticeMode = false,
  hideFeedback = false,
  answersRevealed = false,
  instantFeedback = false,
}) {
  return skillPracticeMode && !hideFeedback && !instantFeedback && !answersRevealed;
}

import { gradeB2Part4Gap } from '@/lib/b2Part4Grading';
import { openGapAnswerMatches } from '@/utils/b2ExamPaperShared';

export function buildBulkAnswerCheckUpdate({
  openQuestionNumbers = [],
  openInputs = {},
  openChecks = {},
  openGrades = {},
  usePart4V2Grading = false,
  part4ParsedKeys = null,
  openAnswerMap,
  normalizeText,
  getOpenQuestionKey,
  mcqGroups = [],
  getMcqQuestionKey,
  selectedOptions = {},
  checkedQuestions = {},
  includeUnanswered = false,
}) {
  const nextOpenChecks = { ...openChecks };
  const nextOpenGrades = { ...openGrades };
  const nextChecked = { ...checkedQuestions };
  let hasAnyAnswer = false;

  openQuestionNumbers.forEach((questionNumber) => {
    const questionKey = getOpenQuestionKey(questionNumber);
    const value = openInputs[questionKey] ?? '';
    const hasAnswer = Boolean(String(value).trim());
    if (!hasAnswer && !includeUnanswered) return;
    if (hasAnswer) hasAnyAnswer = true;

    if (usePart4V2Grading && part4ParsedKeys) {
      if (nextOpenGrades[questionKey] && typeof nextOpenGrades[questionKey].score === 'number') {
        return;
      }
      nextOpenGrades[questionKey] = gradeB2Part4Gap(value, part4ParsedKeys, questionNumber);
      return;
    }

    if (typeof nextOpenChecks[questionKey] === 'boolean') return;
    const expected = openAnswerMap?.get?.(questionNumber) || new Set();
    nextOpenChecks[questionKey] = openGapAnswerMatches(value, expected);
  });

  mcqGroups.forEach((group, groupIndex) => {
    if (group?.questionNumber == null || group.questionNumber === 0) return;
    const questionKey = getMcqQuestionKey(group, groupIndex);
    const hasAnswer = Boolean(selectedOptions[questionKey]);
    if (!hasAnswer && !includeUnanswered) return;
    if (hasAnswer) hasAnyAnswer = true;
    nextChecked[questionKey] = true;
  });

  return { nextOpenChecks, nextOpenGrades, nextChecked, hasAnyAnswer };
}

export function practiceHasCheckableAnswers({
  openQuestionNumbers = [],
  openInputs = {},
  getOpenQuestionKey,
  mcqGroups = [],
  getMcqQuestionKey,
  selectedOptions = {},
}) {
  const hasOpen = openQuestionNumbers.some((questionNumber) => {
    const key = getOpenQuestionKey(questionNumber);
    return Boolean(String(openInputs[key] ?? '').trim());
  });

  if (hasOpen) return true;

  return mcqGroups.some((group, groupIndex) => {
    if (group?.questionNumber == null || group.questionNumber === 0) return false;
    const questionKey = getMcqQuestionKey(group, groupIndex);
    return Boolean(selectedOptions[questionKey]);
  });
}

/**
 * Items evaluated by Check. Instant feedback records on each click, so a gap
 * already checked is left out. The example gap (0) is not an exam item.
 * Parts outside Reading and Use of English 1–4 are not in Error Analytics.
 */
export function learningRecordsFromCheckedPart({
  part,
  examModeActive = false,
  previouslyChecked = {},
  mcqGroups = [],
  getMcqQuestionKey,
  selectedOptions = {},
  openQuestionNumbers = [],
  openInputs = {},
  previousOpenChecks = {},
  nextOpenChecks = {},
  previousOpenGrades = {},
  nextOpenGrades = {},
  usePart4V2Grading = false,
  getOpenQuestionKey,
}) {
  if (examModeActive || part < 1 || part > 4) return [];
  const records = [];

  if (openQuestionNumbers.length && getOpenQuestionKey) {
    for (const questionNumber of openQuestionNumbers) {
      const key = getOpenQuestionKey(questionNumber);
      const studentAnswer = String(openInputs[key] ?? '');
      if (!studentAnswer.trim()) continue;
      if (usePart4V2Grading) {
        const previous = previousOpenGrades[key];
        if (previous && typeof previous.score === 'number') continue;
        const grade = nextOpenGrades[key];
        if (!grade || typeof grade.score !== 'number') continue;
        records.push({
          questionNumber,
          studentAnswer,
          pointsAwarded: grade.score,
          pointsMax: 2,
        });
        continue;
      }
      if (typeof previousOpenChecks[key] === 'boolean') continue;
      const isCorrect = nextOpenChecks[key];
      if (typeof isCorrect !== 'boolean') continue;
      records.push({
        questionNumber,
        studentAnswer,
        pointsAwarded: isCorrect ? 1 : 0,
        pointsMax: 1,
      });
    }
    return records;
  }

  mcqGroups.forEach((group, index) => {
    if (group?.questionNumber == null || group.questionNumber === 0) return;
    const key = getMcqQuestionKey(group, index);
    if (previouslyChecked[key]) return;
    const option = (group.options || []).find((item) => item.id === selectedOptions[key]);
    if (!option) return;
    records.push({
      questionNumber: group.questionNumber,
      studentAnswer: option.formattedText || option.respuesta || '',
      pointsAwarded: option.correcta ? 1 : 0,
      pointsMax: 1,
    });
  });
  return records;
}
