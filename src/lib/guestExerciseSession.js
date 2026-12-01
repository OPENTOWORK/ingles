import { createSupabaseServerClient } from '@/lib/supabase/server';

/** Sesión real, no solo la presencia de una cookie. Sin sesión, el visitante ve la muestra. */
export async function hasPracticeSession() {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data?.user?.id) return false;
    return true;
  } catch {
    return false;
  }
}
