import { TRAINING_GROUPS, TRAINING_PUBLISHED_EXERCISES } from '@/lib/trainingCatalog';
import { buildErrorAnalyticsDiagnosis } from '@/lib/learningItemResults/diagnosis';
import { trainingRouteForSkill } from '@/lib/ruoeErrorAnalytics/trainingRoutes';

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_TIME_ZONE = 'Europe/Madrid';

export const MISSIONS_MAX = 2;
export const MISSIONS_MIN_ITEMS = 5;
export const MISSIONS_MIN_EQUIVALENT_ERRORS = 3;
export const MISSIONS_NO_RESULTS =
  'Start practising to find out what you need to improve on! Check out Error Analytics in your profile.';
export const MISSIONS_INSUFFICIENT =
  'Keep practising. Your next weekly missions will appear when there is enough evidence.';
export const MISSIONS_PRACTISE_LABEL = 'Practise';

const GROUP_COLOUR = {
  blue: '#168ed4',
  green: '#1a9269',
  violet: '#7144a0',
  pink: '#d91c70',
};

const WEEKDAY_INDEX = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };

function zonedParts(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  return Object.fromEntries(parts.map((part) => [part.type, part.value]));
}

function zonedTimeToUtc(localIso, timeZone) {
  const utcGuess = new Date(`${localIso}Z`);
  const parts = zonedParts(utcGuess, timeZone);
  const zonedAsUtc = Date.parse(
    `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}Z`,
  );
  return new Date(utcGuess.getTime() - (zonedAsUtc - utcGuess.getTime()));
}

/** Monday 00:00 in Europe/Madrid. weekKey is that Monday as YYYY-MM-DD. */
export function weekWindow(now = new Date(), timeZone = WEEK_TIME_ZONE) {
  const end = now instanceof Date ? now : new Date(now);
  const parts = zonedParts(end, timeZone);
  const midnight = zonedTimeToUtc(`${parts.year}-${parts.month}-${parts.day}T00:00:00`, timeZone);
  const weekStart = new Date(midnight.getTime() - WEEKDAY_INDEX[parts.weekday] * DAY_MS);
  const startParts = zonedParts(weekStart, timeZone);
  return {
    weekKey: `${startParts.year}-${startParts.month}-${startParts.day}`,
    weekStart,
    generatedFrom: weekStart.toISOString(),
  };
}

function publishedByDefault(skillId) {
  return TRAINING_PUBLISHED_EXERCISES.some((exercise) => exercise.skillId === skillId);
}

function skillsOf(diagnosis) {
  const found = [];
  for (const group of diagnosis.groups) {
    for (const skill of group.skills) {
      found.push({
        groupTitle: group.title,
        tone: group.tone,
        colour: GROUP_COLOUR[group.tone] || '#734a91',
        skill,
      });
    }
  }
  return found;
}

function eligibleSkills(diagnosis, hasPublishedResource) {
  return skillsOf(diagnosis)
    .filter(({ skill }) => {
      const route = trainingRouteForSkill(skill.skillId);
      return (
        skill.attempts >= MISSIONS_MIN_ITEMS &&
        skill.equivalentErrors >= MISSIONS_MIN_EQUIVALENT_ERRORS &&
        skill.practiceOffer?.active === true &&
        Boolean(route) &&
        hasPublishedResource(skill.skillId)
      );
    })
    .sort(
      (a, b) =>
        b.skill.weightedEquivalentErrors - a.skill.weightedEquivalentErrors ||
        a.skill.recentAccuracy - b.skill.recentAccuracy ||
        b.skill.attempts - a.skill.attempts ||
        String(b.skill.latestErrorAt || '').localeCompare(String(a.skill.latestErrorAt || '')) ||
        a.skill.visibleName.localeCompare(b.skill.visibleName),
    );
}

function currentSkill(diagnosis, skillId) {
  for (const group of diagnosis.groups) {
    const skill = group.skills.find((entry) => entry.skillId === skillId);
    if (skill) return skill;
  }
  return null;
}

/**
 * Skills are chosen from results answered before Monday 00:00 Europe/Madrid.
 * Counts shown on the card use the current diagnosis, so practice during the
 * week updates the numbers without replacing the skills.
 */
export function buildWeeklyMissions(rows, { now = new Date(), hasPublishedResource = publishedByDefault } = {}) {
  const end = now instanceof Date ? now : new Date(now);
  const { weekKey, weekStart, generatedFrom } = weekWindow(end);
  const list = Array.isArray(rows) ? rows : [];
  const current = buildErrorAnalyticsDiagnosis(list, { now: end });
  const prior = list.filter((row) => {
    const at = new Date(row.answered_at).getTime();
    return Number.isFinite(at) && at < weekStart.getTime();
  });
  const frozen = buildErrorAnalyticsDiagnosis(prior, { now: weekStart });
  const chosen = eligibleSkills(frozen, hasPublishedResource).slice(0, MISSIONS_MAX);
  const missions = chosen.map(({ groupTitle, colour, skill }) => {
    const live = currentSkill(current, skill.skillId) || skill;
    const route = trainingRouteForSkill(skill.skillId);
    return {
      weekKey,
      generatedFrom,
      skillId: skill.skillId,
      visibleName: skill.visibleName,
      group: groupTitle,
      colour,
      attempts: live.attempts,
      equivalentErrors: live.equivalentErrors,
      recentAccuracy: live.recentAccuracy,
      practiceOffer: {
        active: true,
        href: route,
        label: MISSIONS_PRACTISE_LABEL,
        message: null,
      },
      trainingRoute: route,
    };
  });

  let status = 'insufficient';
  if (missions.length > 0) status = 'ready';
  else if (current.empty) status = 'no-results';

  return {
    weekKey,
    generatedFrom,
    status,
    missions,
  };
}

export function missionsDisplayText(weekly) {
  if (!weekly || weekly.status === 'no-results') return MISSIONS_NO_RESULTS;
  if (weekly.status === 'insufficient') return MISSIONS_INSUFFICIENT;
  return (weekly.missions || [])
    .map((mission) => [mission.visibleName, mission.group, mission.practiceOffer?.label].filter(Boolean).join(' '))
    .join('\n');
}

export const MISSION_GROUP_TITLES = TRAINING_GROUPS.map((group) => group.title);
