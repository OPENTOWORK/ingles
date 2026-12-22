'use client';

import DraloThinking from '@/components/dralo/DraloThinking';
import { splitRuoeExplanation } from '@/utils/ruoeAnswerReview';
import reviewStyles from '@/components/exam/RuoeAnswerReview.module.css';

/**
 * @param {{ hint?: { loading?: boolean, error?: string | null, text?: string | null } }} props
 */
export default function LevelsAnswerJustification({ hint, skillLabel = '', ruoeReview = false, expandReview = false, readingReview = false, readingPassage = '', readingGap, exactEvidence = '', hideEvidence = false, evidenceOnly = false, onOpenReview }) {
  if (!ruoeReview && (!hint || (!hint.loading && !hint.error && !hint.text))) return null;

  if (!ruoeReview && hint?.loading) {
    return (
      <DraloThinking
        variant="inline"
        size={40}
        label="Dralo is writing the explanation"
        className="dralo-thinking--tight"
      />
    );
  }

  if (!ruoeReview && hint?.error) {
    return (
      <p className="levels-answer-justification__error">
        {hint.error === true || !hint.error
          ? 'Explanation temporarily unavailable.'
          : hint.error}
      </p>
    );
  }

  const review = ruoeReview ? splitRuoeExplanation(hint?.text) : null;
  const onReviewToggle = (event) => {
    if (event.currentTarget.open && !(evidenceOnly && exactEvidence)) onOpenReview?.();
  };
  const explanation = String(hint?.text || '');
  const quote = readingReview ? exactEvidence || explanation.match(/[“"]([^”"]+)[”"]/)?.[1] : '';
  const normalise = (value) => value.replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
  const gapMarker = readingGap ? new RegExp('\\(' + Number(readingGap) + '\\)\\s*(?:_+|\\.{2,}|…{2,})?') : null;
  const gapContext = gapMarker ? readingPassage.split(gapMarker) : [];
  const adjacentText = gapContext.length === 2
    ? gapContext[0].trim().split(/\s+/).slice(-16).join(' ')
    : '';
  const passageText = normalise(readingPassage);
  const verifiedQuote = quote && [quote, quote.replace(/[.!?]+$/, '')]
    .find((candidate) => normalise(candidate) && passageText.includes(normalise(candidate)));
  const evidence = verifiedQuote || adjacentText;
  const reason = explanation.replace(/^The correct answer is [A-G]\.\s*/i, '')
    .replace(/^The text says:\s*[“"][^”"]+[”"][.!]?\s*/i, '');
  const reviewSections = readingReview ? [
    ...(!hideEvidence ? [{ title: 'Evidence in the text', text: evidence, empty: 'No exact quotation is available for this answer.' }] : []),
    ...(!evidenceOnly ? [{ title: 'Why it’s correct', text: reason, empty: 'Explanation temporarily unavailable.' }] : []),
  ] : review && [
    { title: 'What it tests', text: skillLabel || review.focus, empty: 'A skill label is unavailable for this question.' },
    { title: 'Why it’s correct', text: review.reason, empty: 'Explanation temporarily unavailable.' },
  ];
  return (
    <div className={ruoeReview ? reviewStyles.feedback : 'levels-answer-justification'}>
      {reviewSections ? reviewSections.map(({ title, text, empty }) => (
        <details className={reviewStyles.feedbackSection} key={title} open={expandReview || undefined} onToggle={onReviewToggle}>
          <summary className={reviewStyles.toggle}>{title}</summary>
          <p className={reviewStyles.feedbackBody}>
            {evidenceOnly && text ? text : hint?.loading || (!hint?.text && !hint?.error)
              ? <span role="status">Loading…</span>
              : hint?.error ? 'Explanation temporarily unavailable.' : text || empty}
          </p>
        </details>
      )) : <p className="levels-answer-justification__text">💡 {hint.text}</p>}
    </div>
  );
}
