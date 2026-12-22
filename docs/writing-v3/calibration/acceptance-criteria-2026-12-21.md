# Writing v3 acceptance criteria — 21 December 2026

Set before any baseline or candidate run in this evaluation.

## Versions

- Baseline: `main` at `935bc7ef`, app version 1.0.86, Writing v3 files as committed. Model `gpt-4o-2024-08-06`, temperature 0, strict JSON schema.
- Candidate: the same baseline plus two independently attributable changes only:
  1. FH-03 no longer treats the official phrase “a limited number of cohesive devices” as connector counting.
  2. The assessment prompt states that marks 1–5 must include a non-null `why_not_lower`, and only band 0 may leave it null.
- The 18 December rubric edits stay preserved and are not part of this candidate. Those edits already failed to improve the 12-script set.

## Fresh reference set

A fresh set needs unused scripts for Part 1 and Part 2, across a range of bands, with official examiner marks or teacher marks agreed before DRALO is run. If that set is not available, the fresh-set criteria are unmet and a release cannot be recommended.

## Marking, raw examiner marks, 12 known scripts

- Exact criterion matches must be at least the baseline count.
- Mean absolute error for Content, Communicative Achievement, Organisation and Language must each be no worse than the baseline by more than 0.10.
- The number of criterion gaps of two or more bands must not increase.
- Mean signed error (DRALO minus Cambridge) for each criterion must not move further from zero than the baseline by more than 0.15.
- G-07, G-08, G-09 and G-10 are reported on their own. A gain on G-09 alone does not meet the criteria.

## Learner-facing correction, full flow

For each script, record whether the learner receives v3 feedback, a legacy fallback, or no correction.

- The number of scripts that complete with v3 feedback must be at least the baseline count.
- G-01 must complete with v3 feedback on the candidate.
- G-10 must complete with v3 feedback on the candidate.
- No script that received a correction on the baseline may receive no correction on the candidate.
- When v3 feedback is shown, the four marks and the total must equal the accepted assessment.
- Raw examiner marks and the marks the learner actually receives are reported separately.

## Feedback

- Part 1 and Part 2 comments justify the mark with evidence from the script or a named task gap.
- Each criterion card gives a specific next step.
- On a script that omits a required point, the examiner names the omission and the Content card names the same omission.

## Release rule

Recommend release only if every applicable criterion is met, the candidate improves the learner experience across the set, and there is no material regression. If the fresh set is missing, keep the current version. A wider redesign is justified only if the baseline itself fails the learner goal across the set.
