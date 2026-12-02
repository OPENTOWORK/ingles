-- Apply learning_item_results.sql first.
-- Pending until the Training catalog scope is confirmed. Not applied yet.
-- Rollback: DROP POLICY learning_attempt_completions_select_own ON public.learning_attempt_completions;
-- then DROP TABLE public.learning_attempt_completions;
-- One row means the student finished one Exam Practice part or one Training journey.
-- Exam Mode may reuse one attempt_id for several parts, so the part is part of the key.
-- A single evaluated item is not a completion. Day streak reads this table, not item rows.

CREATE TABLE public.learning_attempt_completions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  source text NOT NULL CHECK (source IN ('exam_practice', 'training')),
  attempt_id uuid NOT NULL,
  resource_key text NOT NULL,
  completed_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT learning_attempt_completions_once
    UNIQUE (user_id, source, attempt_id, resource_key)
);

CREATE INDEX learning_attempt_completions_user_time_idx
  ON public.learning_attempt_completions (user_id, completed_at DESC);

ALTER TABLE public.learning_attempt_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_attempt_completions FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.learning_attempt_completions FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.learning_attempt_completions TO authenticated;

CREATE POLICY learning_attempt_completions_select_own
  ON public.learning_attempt_completions
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- No INSERT, UPDATE or DELETE policy.
-- The server route inserts with the service role, which bypasses RLS.
-- Account deletion removes rows through ON DELETE CASCADE.
