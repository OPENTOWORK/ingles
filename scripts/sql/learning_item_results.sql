-- Apply this file before learning_attempt_completions.sql.
-- Pending until the Training catalog scope is confirmed. Not applied yet.
-- Rollback: DROP POLICY learning_item_results_select_own ON public.learning_item_results;
-- then DROP TABLE public.learning_item_results;
-- One row per evaluated item. Totals and accuracy are calculated when reading.
-- A finished Exam Practice part or Training journey is recorded in the second script.

CREATE TABLE public.learning_item_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  source text NOT NULL CHECK (source IN ('exam_practice', 'training')),
  practice_mode text NOT NULL CHECK (practice_mode IN ('skill_practice', 'exam_mode', 'training')),
  attempt_id uuid NOT NULL,
  item_key text NOT NULL,
  exam_id uuid NULL REFERENCES public.levels_examenes (id) ON DELETE SET NULL,
  exam_number smallint NULL CHECK (exam_number IS NULL OR exam_number BETWEEN 1 AND 20),
  live_question_uuid uuid NULL REFERENCES public.levels_preguntas (id) ON DELETE SET NULL,
  part smallint NULL CHECK (part IS NULL OR part BETWEEN 1 AND 4),
  question_number smallint NULL,
  item_index smallint NULL,
  tag_id text NULL,
  exam_tag text NULL,
  skill_id text NOT NULL,
  exercise_id text NULL,
  set_id text NULL,
  is_correct boolean NOT NULL,
  points_awarded smallint NOT NULL,
  points_max smallint NOT NULL,
  student_answer text NULL,
  accepted_answer text NULL,
  answered_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT learning_item_results_attempt_item_key
    UNIQUE (user_id, source, attempt_id, item_key),
  CONSTRAINT learning_item_results_points_valid
    CHECK (points_awarded >= 0 AND points_max >= 1 AND points_awarded <= points_max),
  CONSTRAINT learning_item_results_exam_shape
    CHECK (
      source <> 'exam_practice'
      OR (
        practice_mode IN ('skill_practice', 'exam_mode')
        AND tag_id IS NOT NULL
        AND exam_tag IS NOT NULL
        AND item_key = tag_id
        AND part IS NOT NULL
        AND question_number IS NOT NULL
        AND item_index IS NOT NULL
        AND (
          (part < 4 AND points_max = 1 AND points_awarded IN (0, 1) AND is_correct = (points_awarded = 1))
          OR
          (part = 4 AND points_max = 2 AND points_awarded IN (0, 1, 2) AND is_correct = (points_awarded = 2))
        )
      )
    ),
  CONSTRAINT learning_item_results_training_shape
    CHECK (
      source <> 'training'
      OR (
        practice_mode = 'training'
        AND exercise_id IS NOT NULL
        AND tag_id IS NULL
        AND is_correct = (points_awarded = points_max)
      )
    )
);

CREATE INDEX learning_item_results_user_skill_time_idx
  ON public.learning_item_results (user_id, skill_id, answered_at DESC);

CREATE INDEX learning_item_results_user_source_time_idx
  ON public.learning_item_results (user_id, source, answered_at DESC);

ALTER TABLE public.learning_item_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_item_results FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.learning_item_results FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.learning_item_results TO authenticated;

CREATE POLICY learning_item_results_select_own
  ON public.learning_item_results
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- No INSERT, UPDATE or DELETE policy.
-- The server route inserts with the service role, which bypasses RLS.
-- Account deletion removes rows through ON DELETE CASCADE.
