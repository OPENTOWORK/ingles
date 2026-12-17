ALTER TABLE public.levels_justificaciones
  ADD COLUMN IF NOT EXISTS cache_key text;

CREATE UNIQUE INDEX IF NOT EXISTS levels_justificaciones_cache_key_uidx
  ON public.levels_justificaciones (cache_key)
  WHERE cache_key IS NOT NULL;
