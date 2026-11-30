import { NextResponse } from 'next/server';
import { googleSignInUrlWithoutAppRedirect, isSupabaseGoogleAuthorizeUrl } from '@/lib/googleOAuthUrl';
import { getSupabaseAnonKey, getSupabaseUrl } from '@/lib/supabaseEnv';

export const dynamic = 'force-dynamic';

const FAILURE = 'No se pudo abrir Google.';

export async function POST(request) {
  let body = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: FAILURE }, { status: 400 });
  }

  const authorizeUrl = String(body?.url || '');
  if (!isSupabaseGoogleAuthorizeUrl(authorizeUrl, getSupabaseUrl())) {
    return NextResponse.json({ error: FAILURE }, { status: 400 });
  }

  const key = getSupabaseAnonKey();
  let upstream;
  try {
    upstream = await fetch(authorizeUrl, {
      redirect: 'manual',
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
  } catch {
    return NextResponse.json({ error: FAILURE }, { status: 502 });
  }

  const location = upstream.headers.get('location') || '';
  if (upstream.status < 300 || upstream.status >= 400 || !location) {
    return NextResponse.json({ error: FAILURE }, { status: 502 });
  }

  try {
    return NextResponse.json({ url: googleSignInUrlWithoutAppRedirect(location) });
  } catch {
    return NextResponse.json({ error: FAILURE }, { status: 502 });
  }
}
