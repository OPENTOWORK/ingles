const DAY_MS = 24 * 60 * 60 * 1000;
const TIME_ZONE = 'Europe/Madrid';

function zonedParts(date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  return Object.fromEntries(parts.map((part) => [part.type, part.value]));
}

function zonedTimeToUtc(localIso) {
  const utcGuess = new Date(`${localIso}Z`);
  const parts = zonedParts(utcGuess);
  const zonedAsUtc = Date.parse(
    `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}Z`,
  );
  return new Date(utcGuess.getTime() - (zonedAsUtc - utcGuess.getTime()));
}

/** Calendar day in Europe/Madrid, YYYY-MM-DD. */
export function madridDayKey(date) {
  const parts = zonedParts(date instanceof Date ? date : new Date(date));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function shiftMadridDay(dayKey, days) {
  const [year, month, day] = String(dayKey).split('-').map(Number);
  const noon = new Date(Date.UTC(year, month - 1, day + days, 12, 0, 0));
  return madridDayKey(noon);
}

/** Start of the Madrid day four days before today. Four consecutive days are enough. */
export function streakHistoryStart(now = new Date()) {
  const end = now instanceof Date ? now : new Date(now);
  return zonedTimeToUtc(`${shiftMadridDay(madridDayKey(end), -4)}T00:00:00`);
}

export function isPracticeCompletion(record) {
  return record?.source === 'exam_practice' || record?.source === 'training';
}

export function streakPercent(days) {
  const index = Math.max(0, Math.min(4, Math.floor(Number(days) || 0)));
  return [0, 25, 50, 75, 100][index];
}

/**
 * Consecutive Madrid days with a completed Exam Practice part or Training set.
 * Today counts when it has a completion. Otherwise the streak may continue from yesterday.
 * A missing day ends it. The result stops at 4 because that is already 100%.
 */
export function streakFromCompletions(completions, now = new Date()) {
  const end = now instanceof Date ? now : new Date(now);
  const days = new Set();
  for (const record of Array.isArray(completions) ? completions : []) {
    if (!isPracticeCompletion(record) || !record.completed_at) continue;
    const at = new Date(record.completed_at);
    if (Number.isNaN(at.getTime())) continue;
    days.add(madridDayKey(at));
  }

  const today = madridDayKey(end);
  const yesterday = shiftMadridDay(today, -1);
  const start = days.has(today) ? today : days.has(yesterday) ? yesterday : null;
  if (!start) return 0;

  let count = 0;
  let cursor = start;
  while (days.has(cursor) && count < 4) {
    count += 1;
    cursor = shiftMadridDay(cursor, -1);
  }
  return count;
}
