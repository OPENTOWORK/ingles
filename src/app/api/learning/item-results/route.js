import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { ERROR_ANALYTICS_SOURCE_CAP, ERROR_ANALYTICS_WINDOW_DAYS } from '@/lib/learningItemResults/diagnosis';
import {
  isLearningResultsTableMissing,
  learningReadScope,
  learningResultsSourceQuery,
  mergeLearningResultRows,
} from '@/lib/learningItemResults/readScope';
import { prepareLearningItemResult } from '@/lib/learningItemResults/prepare';
import { streakHistoryStart } from '@/lib/learningItemResults/streak';
import { weekWindow } from '@/lib/learningItemResults/missions';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseServiceRoleKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

const MAX_ITEMS = 40;

async function sessionUserId(request) {
  const authHeader = request.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token || !supabaseUrl || !supabaseAnonKey) return null;
  const authClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await authClient.auth.getUser(token);
  if (error || !data?.user?.id) return null;
  return data.user.id;
}

async function insertRow(admin, row) {
  const { data, error } = await admin
    .from('learning_item_results')
    .insert({ ...row, answered_at: new Date().toISOString() })
    .select('id')
    .maybeSingle();

  if (!error) return { ok: true, created: true, id: data?.id ?? null };
  if (error.code === '23505') return { ok: true, duplicate: true };
  if (error.code === '42P01' || error.code === 'PGRST205') {
    return { ok: false, error: 'table-missing' };
  }
  return { ok: false, error: 'insert-failed' };
}

const READ_COLUMNS = 'source,attempt_id,item_key,skill_id,points_awarded,points_max,is_correct,answered_at,part';
const DAY_MS = 24 * 60 * 60 * 1000;

function requestedUserId(request) {
  try {
    const url = new URL(request.url);
    return url.searchParams.get('user_id') || url.searchParams.get('userId') || null;
  } catch {
    return null;
  }
}

export async function GET(request) {
  try {
    if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceRoleKey) {
      return NextResponse.json({ error: 'server-not-configured' }, { status: 503 });
    }

    const scope = learningReadScope(await sessionUserId(request), requestedUserId(request));
    if (!scope.ok) return NextResponse.json({ error: scope.error }, { status: 401 });

    const admin = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const now = new Date();
    const { weekStart } = weekWindow(now);
    const currentSince = new Date(now.getTime() - ERROR_ANALYTICS_WINDOW_DAYS * DAY_MS).toISOString();
    const frozenSince = new Date(weekStart.getTime() - ERROR_ANALYTICS_WINDOW_DAYS * DAY_MS).toISOString();
    const frozenUntil = weekStart.toISOString();
    const currentRows = [];
    const frozenRows = [];

    for (const source of ['exam_practice', 'training']) {
      const current = await learningResultsSourceQuery(
        admin.from('learning_item_results').select(READ_COLUMNS),
        {
          userId: scope.userId,
          source,
          since: currentSince,
          limit: ERROR_ANALYTICS_SOURCE_CAP,
        },
      );
      if (isLearningResultsTableMissing(current.error)) {
        return NextResponse.json({ ok: true, rows: [], completions: [], tableMissing: true });
      }
      if (current.error) return NextResponse.json({ error: 'read-failed' }, { status: 500 });
      currentRows.push(...(current.data || []));

      const frozen = await learningResultsSourceQuery(
        admin.from('learning_item_results').select(READ_COLUMNS),
        {
          userId: scope.userId,
          source,
          since: frozenSince,
          until: frozenUntil,
          limit: ERROR_ANALYTICS_SOURCE_CAP,
        },
      );
      if (isLearningResultsTableMissing(frozen.error)) {
        return NextResponse.json({ ok: true, rows: [], completions: [], tableMissing: true });
      }
      if (frozen.error) return NextResponse.json({ error: 'read-failed' }, { status: 500 });
      frozenRows.push(...(frozen.data || []));
    }

    const rows = mergeLearningResultRows(currentRows, frozenRows);

    const completionsQuery = await admin
      .from('learning_attempt_completions')
      .select('source,completed_at')
      .eq('user_id', scope.userId)
      .gte('completed_at', streakHistoryStart(new Date()).toISOString())
      .order('completed_at', { ascending: false })
      .limit(200);
    const completions = isLearningResultsTableMissing(completionsQuery.error)
      ? []
      : (completionsQuery.data || []);

    return NextResponse.json({ ok: true, rows, completions });
  } catch (error) {
    console.error('api/learning/item-results GET:', error);
    return NextResponse.json({ error: 'server-error' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceRoleKey) {
      return NextResponse.json({ error: 'server-not-configured' }, { status: 503 });
    }

    const userId = await sessionUserId(request);
    if (!userId) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });

    const body = await request.json().catch(() => null);
    const items = Array.isArray(body?.items) ? body.items : [body];
    if (!items.length || items.length > MAX_ITEMS || items.some((item) => !item || typeof item !== 'object')) {
      return NextResponse.json({ error: 'invalid-body' }, { status: 400 });
    }

    const admin = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const results = [];
    for (const item of items) {
      const prepared = prepareLearningItemResult({ userId, body: item });
      if (!prepared.ok) {
        results.push({ ok: false, error: prepared.error });
        continue;
      }
      results.push(await insertRow(admin, prepared.row));
    }

    if (items.length === 1 && results[0] && !results[0].ok) {
      const status = results[0].error === 'table-missing' ? 503 : 400;
      return NextResponse.json({ error: results[0].error }, { status });
    }

    return NextResponse.json({ ok: true, results });
  } catch (error) {
    console.error('api/learning/item-results:', error);
    return NextResponse.json({ error: 'server-error' }, { status: 500 });
  }
}
