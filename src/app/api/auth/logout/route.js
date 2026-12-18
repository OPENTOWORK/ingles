import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/**
 * Cierra solo la sesión que el navegador pidió cerrar.
 * Si entretanto hubo un login nuevo, esas cookies no se tocan.
 */
export async function POST(req) {
  try {
    const supabase = await createSupabaseServerClient();
    const requested = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
    const { data: { session } } = await supabase.auth.getSession();
    const current = session?.access_token || '';
    if (requested && current && requested !== current) {
      return NextResponse.json({ ok: true, skipped: true });
    }
    await supabase.auth.signOut({ scope: 'local' });
  } catch (error) {
    console.error('[api/auth/logout]', error?.message || error);
  }

  return NextResponse.json({ ok: true });
}
