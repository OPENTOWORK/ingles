import { NextResponse } from 'next/server';
import { getSupabaseUserFromRequest } from '@/lib/getSupabaseUserFromRequest';
import { parseGuestAttempt } from '@/lib/guestAttemptStore';

export const dynamic = 'force-dynamic';

/** Comprueba la sesión y el intento. El guardado del progreso lo hace la práctica ya existente. */
export async function POST(req) {
  const auth = await getSupabaseUserFromRequest(req);
  if (!auth?.user?.id) {
    return NextResponse.json({ error: 'AUTH_REQUIRED' }, { status: 401 });
  }

  let body = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const attempt = parseGuestAttempt(body?.attempt || body);
  if (!attempt) {
    return NextResponse.json({ error: 'INVALID' }, { status: 400 });
  }

  return NextResponse.json(
    { ok: true },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
