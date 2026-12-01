import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { assessAttemptCompletion, rowsForAttemptCompletion } from '@/lib/learningItemResults/attemptCompletion';
import { isLearningAttemptId } from '@/lib/learningItemResults/attemptId';
import { isLearningResultsTableMissing } from '@/lib/learningItemResults/readScope';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseServiceRoleKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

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

function resourceKey(body) {
  if (body.source === 'exam_practice') {
    return `exam:${Number(body.examNumber)}:part:${Number(body.part)}`;
  }
  const skill = String(body.skillId || '').trim();
  return skill ? `exercise:${body.exerciseId}:skill:${skill}` : `exercise:${body.exerciseId}`;
}

export async function POST(request) {
  try {
    if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceRoleKey) {
      return NextResponse.json({ error: 'server-not-configured' }, { status: 503 });
    }

    const userId = await sessionUserId(request);
    if (!userId) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });

    const body = await request.json().catch(() => null);
    const source = body?.source;
    const attemptId = body?.attemptId;
    if (!isLearningAttemptId(attemptId) || (source !== 'exam_practice' && source !== 'training')) {
      return NextResponse.json({ error: 'invalid-body' }, { status: 400 });
    }

    const admin = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const existing = await admin
      .from('learning_item_results')
      .select('item_key,part')
      .eq('user_id', userId)
      .eq('source', source)
      .eq('attempt_id', attemptId);

    if (isLearningResultsTableMissing(existing.error)) {
      return NextResponse.json({ ok: true, skipped: true, reason: 'table-missing' });
    }
    if (existing.error) return NextResponse.json({ error: 'read-failed' }, { status: 500 });

    const rows = rowsForAttemptCompletion(existing.data || [], { source, part: body.part });
    const recordedKeys = [...new Set(rows.map((row) => row.item_key))];
    const assessment = assessAttemptCompletion({
      source,
      part: body.part,
      exerciseId: body.exerciseId,
      skillId: body.skillId,
      sessionSize: body.sessionSize,
      itemKeys: body.itemKeys,
      recordedKeys,
      evaluatedItemCount: recordedKeys.length,
    });
    if (!assessment.ok) {
      return NextResponse.json({ ok: false, error: assessment.reason }, { status: 400 });
    }

    const { error } = await admin.from('learning_attempt_completions').insert({
      user_id: userId,
      source,
      attempt_id: attemptId,
      resource_key: resourceKey(body),
      completed_at: new Date().toISOString(),
    });

    if (!error) return NextResponse.json({ ok: true, created: true });
    if (error.code === '23505') return NextResponse.json({ ok: true, duplicate: true });
    if (isLearningResultsTableMissing(error)) {
      return NextResponse.json({ ok: true, skipped: true, reason: 'table-missing' });
    }
    return NextResponse.json({ error: 'insert-failed' }, { status: 500 });
  } catch (error) {
    console.error('api/learning/attempt-completions:', error);
    return NextResponse.json({ error: 'server-error' }, { status: 500 });
  }
}
