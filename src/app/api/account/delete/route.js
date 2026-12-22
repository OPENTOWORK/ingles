import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getSupabaseUserFromRequest } from '@/lib/getSupabaseUserFromRequest';
import {
  getSupabaseAnonKey,
  getSupabaseServiceRoleKey,
  getSupabaseUrl,
} from '@/lib/supabaseEnv';
import {
  getSubscriptionsDb,
  scheduleSubscriptionCancelAtPeriodEnd,
} from '@/lib/stripe/subscriptions';

const CODE_WINDOW_MS = 15 * 60 * 1000;
const MAX_CODE_ATTEMPTS = 5;

/** @type {Map<string, { n: number, reset: number }>} */
const codeAttempts = new Map();

function tryConsumeCodeAttempt(userId) {
  const now = Date.now();
  for (const [key, bucket] of codeAttempts) {
    if (now > bucket.reset) codeAttempts.delete(key);
  }
  let bucket = codeAttempts.get(userId);
  if (!bucket || now > bucket.reset) {
    bucket = { n: 0, reset: now + CODE_WINDOW_MS };
    codeAttempts.set(userId, bucket);
  }
  if (bucket.n >= MAX_CODE_ATTEMPTS) return false;
  bucket.n += 1;
  return true;
}

function getServiceDb() {
  const url = getSupabaseUrl();
  const serviceKey = getSupabaseServiceRoleKey();
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Solo prueba que el código es del dueño del correo; la sesión que devuelve Supabase se descarta. */
async function verifyDeletionCode({ email, code, otpType }) {
  const client = createClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.verifyOtp({ email, token: code, type: otpType });
  if (error) return null;
  return data?.user || null;
}

/** Usuarios_y_Perfil_users no cuelga de auth.users: hay que borrarlo a mano. */
async function deleteAppUserRows(db, userId) {
  const steps = [
    { table: 'Usuarios_y_Perfil_profiles', column: 'user_id' },
    { table: 'Usuarios_y_Perfil_users', column: 'id' },
  ];
  for (const { table, column } of steps) {
    const { error } = await db.from(table).delete().eq(column, userId);
    if (error) return `${table}: ${error.message}`;
  }
  return null;
}

export async function POST(req) {
  try {
    const auth = await getSupabaseUserFromRequest(req);
    if (!auth?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const code = String(body?.code ?? '').trim();
    if (!/^\d{6}$/.test(code)) {
      return NextResponse.json({ error: 'Enter the 6-digit code from your email.' }, { status: 400 });
    }
    const otpType = body?.otpType === 'email' ? 'email' : 'magiclink';

    const db = getServiceDb();
    if (!db) {
      return NextResponse.json(
        { error: 'Account deletion is not configured (missing service role).' },
        { status: 503 },
      );
    }

    const userId = auth.user.id;
    if (!tryConsumeCodeAttempt(userId)) {
      return NextResponse.json(
        { error: 'Too many attempts. Wait a few minutes and request a new code.' },
        { status: 429 },
      );
    }

    const verifiedUser = await verifyDeletionCode({ email: auth.user.email, code, otpType });
    if (verifiedUser?.id !== userId) {
      return NextResponse.json(
        { error: 'Invalid or expired code. Request a new one.' },
        { status: 400 },
      );
    }

    const subscriptionsDb = getSubscriptionsDb();

    let subscriptionResult = { scheduled: false };
    if (subscriptionsDb) {
      try {
        subscriptionResult = await scheduleSubscriptionCancelAtPeriodEnd(subscriptionsDb, userId);
      } catch (err) {
        console.error('[account/delete] Stripe cancel at period end:', err);
        return NextResponse.json(
          { error: 'Could not schedule subscription cancellation. Try again or contact support.' },
          { status: 502 },
        );
      }
    }

    const cleanupError = await deleteAppUserRows(db, userId);
    if (cleanupError) {
      console.error('[account/delete] cleanup:', cleanupError);
      return NextResponse.json(
        { error: 'Could not delete account. Try again or contact support.' },
        { status: 500 },
      );
    }

    const { error: authDeleteError } = await db.auth.admin.deleteUser(userId);
    if (authDeleteError) {
      const msg = String(authDeleteError.message || '').toLowerCase();
      const notFound = msg.includes('not found') || authDeleteError.status === 404;
      if (!notFound) {
        console.error('[account/delete] auth:', authDeleteError);
        return NextResponse.json(
          { error: 'Could not delete account. Try again or contact support.' },
          { status: 500 },
        );
      }
    }

    return NextResponse.json({
      ok: true,
      subscription: subscriptionResult.scheduled
        ? {
            cancelAtPeriodEnd: true,
            accessUntil: subscriptionResult.accessUntil || null,
            alreadyScheduled: Boolean(subscriptionResult.alreadyScheduled),
          }
        : null,
    });
  } catch (err) {
    console.error('[account/delete]', err);
    return NextResponse.json({ error: 'Internal error.' }, { status: 500 });
  }
}
