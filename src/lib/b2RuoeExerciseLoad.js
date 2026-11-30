import { createClient } from '@supabase/supabase-js';
import { unstable_cache } from 'next/cache';
import { getSupabaseAnonKey, getSupabaseUrl } from '@/lib/supabaseEnv';
import { clampB2ExamSlot, fetchB2PreguntasByExamen, resolveB2ExamenId } from '@/utils/b2ResolveExam';
import { getCachedB2Level } from '@/utils/b2LevelCache';
import { extractTextoBloque } from '@/utils/b2ExamTextBlocks';
import { groupRuoeQuestions, partNumberFromRuoeName } from '@/lib/b2RuoeExerciseGroup';

export { groupRuoeQuestions };

function publicSupabase() {
  return createClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

async function loadRuoePartsUncached(slot) {
  const examSlot = clampB2ExamSlot(slot);
  const supabase = publicSupabase();
  const { data: levelData, error: levelError } = await getCachedB2Level(supabase);
  if (levelError || !levelData?.id) {
    return { examSlot, parts: [], error: 'No se pudo obtener el nivel B2.' };
  }

  const { examenId, error: examError } = await resolveB2ExamenId(supabase, levelData.id, {
    slot: examSlot,
  });
  if (examError || !examenId) {
    return { examSlot, parts: [], error: 'No se pudo obtener el examen de B2.' };
  }

  const { data: questionsData, error: questionsError } = await fetchB2PreguntasByExamen(supabase, {
    examenId,
    levelId: levelData.id,
  });
  if (questionsError || !questionsData?.length) {
    return { examSlot, parts: [], error: 'No hay preguntas disponibles.' };
  }

  const partIds = [...new Set(questionsData.map((question) => question.parte_id).filter(Boolean))];
  const questionIds = questionsData.map((question) => question.id);
  const [partsRes, answersRes, openAnswersRes] = await Promise.all([
    supabase.from('levels_partes').select('*').in('id', partIds),
    supabase.from('levels_respuestas').select('id, pregunta_id, respuesta, correcta').in('pregunta_id', questionIds),
    supabase
      .from('levels_respuestas_abiertas')
      .select('id, pregunta_id_abierta, respuesta_texto, grading_metadata')
      .in('pregunta_id_abierta', questionIds),
  ]);

  if (partsRes.error || answersRes.error) {
    return { examSlot, parts: [], error: 'No se pudieron obtener las partes.' };
  }

  return {
    examSlot,
    parts: groupRuoeQuestions(
      questionsData,
      partsRes.data || [],
      answersRes.data || [],
      openAnswersRes.data || [],
    ),
    error: '',
  };
}

const loadRuoePartsCached = unstable_cache(
  async (slot) => loadRuoePartsUncached(slot),
  ['b2-ruoe-public-parts-v1'],
  { revalidate: 3600 },
);

/** Set de ejercicios (examen 1 por defecto). Cache de una hora. */
export async function loadB2RuoeParts(slot = 1) {
  try {
    return await loadRuoePartsCached(clampB2ExamSlot(slot));
  } catch (error) {
    console.error('[b2-ruoe] load', error);
    return { examSlot: clampB2ExamSlot(slot), parts: [], error: 'No se pudo cargar el ejercicio.' };
  }
}

/** Texto visible del enunciado, para comprobar que el HTML lleva el ejercicio. */
export function visibleExerciseText(part) {
  const question = part?.questions?.[0];
  const raw = String(question?.enunciado || '');
  const partNumber = partNumberFromRuoeName(part?.nombre);
  const passage = extractTextoBloque(raw, partNumber, { levelSlug: 'b2' });
  return {
    partNumber,
    instructions: String(part?.descripcion || '').trim(),
    passage: String(passage || raw).trim(),
  };
}
