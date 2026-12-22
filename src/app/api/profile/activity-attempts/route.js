import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { isLearningAttemptId } from '@/lib/learningItemResults/attemptId';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseServiceRoleKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

const ACTIVITY_TYPES = new Set(['full_paper', 'standalone_part', 'paper_part', 'training']);
const SCORE_SOURCES = new Set(['skill_practice', 'exam_mode', 'training']);
const SCORE_STATUSES = new Set(['final', 'missing', 'provisional']);
const SECTIONS = new Set(['reading', 'writing', 'listening', 'speaking']);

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

function isMissingRelation(error) {
  return error?.code === '42P01' || error?.code === 'PGRST205';
}

async function preservePreviousPartScore(admin, fields) {
  if (!fields.examId || !fields.partNumber) return { skipped: true };
  const existing = await admin
    .from('learner_activity_attempts')
    .select('id')
    .eq('user_id', fields.userId)
    .eq('resource_key', fields.resourceKey)
    .limit(1);
  if (existing.error) return { error: existing.error };
  if ((existing.data || []).length) return { skipped: true };

  const previous = await admin
    .from('levels_puntuaciones')
    .select('id, correctas, total_preguntas, created_at, score_source, scoring_version, puntos_obtenidos, puntos_maximos, descripcion')
    .eq('uuid_usuario', fields.userId)
    .eq('examen_id', fields.examId)
    .eq('parte_numero', fields.partNumber)
    .eq('score_source', fields.scoreSource)
    .maybeSingle();
  if (previous.error && !/score_source|schema cache|42703|PGRST204/i.test(String(previous.error.message || previous.error.code || ''))) {
    return { error: previous.error };
  }
  const row = previous.data;
  if (!row?.id || !isLearningAttemptId(row.id)) return { skipped: true };

  const scoringVersion = Number(row.scoring_version) || 1;
  const awarded = scoringVersion === 2 ? row.puntos_obtenidos : row.correctas;
  const max = scoringVersion === 2 ? row.puntos_maximos : row.total_preguntas;
  const hasScore = awarded != null && max != null && Number(max) > 0;
  const insert = await admin.from('learner_activity_attempts').insert({
    user_id: fields.userId,
    attempt_id: row.id,
    activity_type: fields.activityType,
    resource_key: fields.resourceKey,
    level_slug: fields.levelSlug,
    section: fields.section,
    exam_id: fields.examId,
    exam_slot: fields.examSlot,
    part_number: fields.partNumber,
    score_source: fields.scoreSource,
    points_awarded: hasScore ? awarded : null,
    points_max: hasScore ? max : null,
    score_status: hasScore ? 'final' : 'missing',
    completed_at: row.created_at || new Date().toISOString(),
  });
  if (!insert.error) return { created: true };
  if (insert.error.code === '23505') return { skipped: true };
  return { error: insert.error };
}

function finiteOrNull(value) {
  if (value == null || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export async function POST(request) {
  try {
    if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceRoleKey) {
      return NextResponse.json({ error: 'server-not-configured' }, { status: 503 });
    }

    const userId = await sessionUserId(request);
    if (!userId) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });

    const body = await request.json().catch(() => null);
    const attemptId = body?.attemptId;
    const activityType = body?.activityType;
    const resourceKey = String(body?.resourceKey || '').trim();
    const scoreSource = body?.scoreSource;
    const scoreStatus = body?.scoreStatus || 'missing';
    const preservePrevious = body?.preservePrevious === true;
    if (
      (!preservePrevious && !isLearningAttemptId(attemptId)) ||
      (!preservePrevious && !ACTIVITY_TYPES.has(activityType)) ||
      !resourceKey ||
      !SCORE_SOURCES.has(scoreSource) ||
      (!preservePrevious && !SCORE_STATUSES.has(scoreStatus))
    ) {
      return NextResponse.json({ error: 'invalid-body' }, { status: 400 });
    }

    const pointsAwarded = finiteOrNull(body.pointsAwarded);
    const pointsMax = finiteOrNull(body.pointsMax);
    if (!preservePrevious && scoreStatus === 'final' && (pointsAwarded == null || pointsMax == null || pointsMax <= 0)) {
      return NextResponse.json({ error: 'invalid-score' }, { status: 400 });
    }

    const completedAt = body.completedAt ? new Date(body.completedAt) : new Date();
    if (!preservePrevious && Number.isNaN(completedAt.getTime())) {
      return NextResponse.json({ error: 'invalid-date' }, { status: 400 });
    }

    const admin = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    if (preservePrevious) {
      const preserved = await preservePreviousPartScore(admin, {
        userId,
        resourceKey,
        examId: body.examId || null,
        partNumber: body.partNumber != null ? Number(body.partNumber) || null : null,
        scoreSource,
        activityType: activityType === 'paper_part' ? 'paper_part' : 'standalone_part',
        levelSlug: body.levelSlug || null,
        section: SECTIONS.has(body.section) ? body.section : null,
        examSlot: body.examSlot != null ? Number(body.examSlot) || null : null,
      });
      if (preserved.error && !isMissingRelation(preserved.error)) {
        return NextResponse.json({ error: 'preserve-failed' }, { status: 500 });
      }
      return NextResponse.json({ ok: true, preserved: Boolean(preserved.created), skipped: preserved.skipped || false });
    }

    const row = {
      user_id: userId,
      attempt_id: attemptId,
      activity_type: activityType,
      resource_key: resourceKey,
      level_slug: body.levelSlug || null,
      section: SECTIONS.has(body.section) ? body.section : null,
      exam_id: body.examId || null,
      exam_slot: body.examSlot != null ? Number(body.examSlot) || null : null,
      part_number: body.partNumber != null ? Number(body.partNumber) || null : null,
      parent_attempt_id: isLearningAttemptId(body.parentAttemptId) ? body.parentAttemptId : null,
      score_source: scoreSource,
      points_awarded: pointsAwarded,
      points_max: pointsMax,
      score_status: scoreStatus,
      title: body.title ? String(body.title).slice(0, 200) : null,
      completed_at: completedAt.toISOString(),
    };

    const { error } = await admin.from('learner_activity_attempts').insert(row);
    if (!error) return NextResponse.json({ ok: true, created: true });
    if (error.code === '23505') return NextResponse.json({ ok: true, duplicate: true });
    if (isMissingRelation(error)) {
      return NextResponse.json({ ok: true, skipped: true, reason: 'table-missing' });
    }
    return NextResponse.json({ error: 'insert-failed' }, { status: 500 });
  } catch (error) {
    console.error('api/profile/activity-attempts:', error);
    return NextResponse.json({ error: 'server-error' }, { status: 500 });
  }
}
