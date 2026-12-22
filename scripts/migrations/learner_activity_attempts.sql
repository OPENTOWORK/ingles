-- Apply after learning_attempt_completions.sql.
-- Pending until a preview or staging database is available. Do not apply to production from this change.
-- Rollback: DROP POLICY learner_activity_attempts_select_own ON public.learner_activity_attempts;
-- then DROP TABLE public.learner_activity_attempts;
-- One row is one completed activity: a standalone part, a paper part, a full paper, or a Training set.
-- Duplicate writes of the same attempt stay one row. A deliberate retake uses a new attempt_id.

CREATE TABLE public.learner_activity_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  attempt_id uuid NOT NULL,
  activity_type text NOT NULL CHECK (activity_type IN ('full_paper', 'standalone_part', 'paper_part', 'training')),
  resource_key text NOT NULL,
  level_slug text NULL,
  section text NULL CHECK (section IS NULL OR section IN ('reading', 'writing', 'listening', 'speaking')),
  exam_id uuid NULL REFERENCES public.levels_examenes (id) ON DELETE SET NULL,
  exam_slot integer NULL,
  part_number smallint NULL,
  parent_attempt_id uuid NULL,
  score_source text NOT NULL CHECK (score_source IN ('skill_practice', 'exam_mode', 'training')),
  points_awarded numeric NULL,
  points_max numeric NULL,
  score_status text NOT NULL CHECK (score_status IN ('final', 'missing', 'provisional')),
  title text NULL,
  completed_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT learner_activity_attempts_once
    UNIQUE (user_id, attempt_id, activity_type, resource_key),
  CONSTRAINT learner_activity_attempts_score_pair
    CHECK (
      (score_status <> 'final')
      OR (points_awarded IS NOT NULL AND points_max IS NOT NULL AND points_max > 0 AND points_awarded >= 0 AND points_awarded <= points_max)
    )
);

CREATE INDEX learner_activity_attempts_user_time_idx
  ON public.learner_activity_attempts (user_id, completed_at DESC);

ALTER TABLE public.learner_activity_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learner_activity_attempts FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.learner_activity_attempts FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.learner_activity_attempts TO authenticated;

CREATE POLICY learner_activity_attempts_select_own
  ON public.learner_activity_attempts
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- No INSERT, UPDATE or DELETE policy.
-- The server route inserts with the service role, which bypasses RLS.
-- Account deletion removes rows through ON DELETE CASCADE.
