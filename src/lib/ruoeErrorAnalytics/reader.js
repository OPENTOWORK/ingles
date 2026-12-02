import { RUOE_TAGGED_ITEMS } from '@/data/ruoeErrorAnalytics/taggedItems';
import { resolveRuoeTrainingDestination } from '@/lib/ruoeErrorAnalytics/taxonomy';

const items = RUOE_TAGGED_ITEMS;
const byTagId = new Map(items.map((item) => [item.tagId, item]));
const byQuestion = new Map(items.map((item) => [`${item.exam}:${item.part}:${item.item}`, item]));

function withTraining(item) {
  if (!item) return null;
  return {
    ...item,
    training: resolveRuoeTrainingDestination(item.tag),
  };
}

/** Local seed of the 600 audited items. Display names come from the central catalog. */
export function listRuoeAnalyticalItems() {
  return items.map(withTraining);
}

export function getRuoeAnalyticalItem(tagId) {
  return withTraining(byTagId.get(tagId));
}

export function getRuoeAnalyticalItemByQuestion(exam, part, itemNumber) {
  return withTraining(byQuestion.get(`${Number(exam)}:${Number(part)}:${Number(itemNumber)}`));
}
