import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/** Registro mínimo de errores de cliente. Sin correo, nombre ni identificador de cuenta. */
export async function POST(request) {
  let body = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const message = String(body?.message || '').slice(0, 500);
  const path = String(body?.path || '').slice(0, 300);
  const userAgent = String(body?.userAgent || '').slice(0, 240);
  if (!message) return NextResponse.json({ ok: false }, { status: 400 });

  console.error('[client_error]', { message, path, userAgent });
  return new NextResponse(null, { status: 204 });
}
