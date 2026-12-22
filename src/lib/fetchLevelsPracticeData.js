import { formatLevelsPartDisplayName } from '@/utils/formatLevelsPartDisplayName';

const PAGE_SIZE = 1000;

async function fetchAllRows(buildQuery) {
  const rows = [];
  let from = 0;
  while (true) {
    const { data, error } = await buildQuery().range(from, from + PAGE_SIZE - 1);
    if (error) return { data: rows, error };
    const page = data || [];
    rows.push(...page);
    if (page.length < PAGE_SIZE) return { data: rows, error: null };
    from += PAGE_SIZE;
  }
}

function isMissingRelation(error) {
  const code = String(error?.code || '');
  const message = String(error?.message || '');
  return code === '42P01' || code === 'PGRST205' || /does not exist|schema cache/i.test(message);
}

async function fetchPreguntaLevelMap(supabase, preguntaIds) {
  const map = {};
  if (!preguntaIds.length) return map;

  const { data: preguntas } = await supabase
    .from('levels_preguntas')
    .select('id, level_id')
    .in('id', preguntaIds);

  const levelIds = [...new Set((preguntas || []).map((p) => p.level_id).filter(Boolean))];
  const levelNames = {};
  if (levelIds.length) {
    const { data: levels } = await supabase.from('levels').select('id, nombre').in('id', levelIds);
    (levels || []).forEach((l) => {
      levelNames[l.id] = String(l.nombre || '').toLowerCase();
    });
  }

  (preguntas || []).forEach((p) => {
    map[p.id] = levelNames[p.level_id] || 'b2';
  });
  return map;
}

async function fetchPuntuaciones(supabase, userId) {
  const fullSelect =
    'id, examen_id, parte_numero, puntuacion, descripcion, correctas, total_preguntas, aprobado, created_at, score_source, scoring_version, puntos_obtenidos, puntos_maximos';
  const fallbackSelect =
    'id, examen_id, parte_numero, puntuacion, descripcion, correctas, total_preguntas, aprobado, created_at';

  let result = await fetchAllRows(() =>
    supabase
      .from('levels_puntuaciones')
      .select(fullSelect)
      .eq('uuid_usuario', userId)
      .order('created_at', { ascending: false }),
  );
  if (result.error && /schema cache|could not find|does not exist|42703|PGRST204/i.test(String(result.error.message || result.error.code || ''))) {
    result = await fetchAllRows(() =>
      supabase
        .from('levels_puntuaciones')
        .select(fallbackSelect)
        .eq('uuid_usuario', userId)
        .order('created_at', { ascending: false }),
    );
  }
  return result;
}

async function fetchOptionalTable(supabase, table, select, userColumn, userId, orderColumn) {
  const result = await fetchAllRows(() =>
    supabase
      .from(table)
      .select(select)
      .eq(userColumn, userId)
      .order(orderColumn, { ascending: false }),
  );
  if (result.error && isMissingRelation(result.error)) {
    return { data: [], error: null, missing: true };
  }
  return { ...result, missing: false };
}

/** Carga resultados del alumno sin recortar los totales a una página de historial. */
export async function fetchLevelsPracticeData(supabase, userId) {
  if (!userId) {
    return {
      estadisticas: [],
      puntuaciones: [],
      storedAttempts: [],
      completions: [],
      itemResults: [],
      partNames: {},
      examNames: {},
      preguntaLevel: {},
      sources: { attemptsTableMissing: true, completionsTableMissing: true },
    };
  }

  const [estRes, puntRes, attemptsRes, completionsRes, itemsRes] = await Promise.all([
    fetchAllRows(() =>
      supabase
        .from('levels_estadisticas')
        .select(
          'id, parte_id, pregunta_id, accesos, intentos_completados, respuestas_evaluadas, respuestas_correctas, mejor_porcentaje, ultimo_porcentaje, tiempo_segundos_total, ultima_interaccion, creado_en',
        )
        .eq('usuario_id', userId)
        .order('ultima_interaccion', { ascending: false }),
    ),
    fetchPuntuaciones(supabase, userId),
    fetchOptionalTable(
      supabase,
      'learner_activity_attempts',
      'id, attempt_id, activity_type, resource_key, level_slug, section, exam_id, exam_slot, part_number, parent_attempt_id, score_source, points_awarded, points_max, score_status, title, completed_at',
      'user_id',
      userId,
      'completed_at',
    ),
    fetchOptionalTable(
      supabase,
      'learning_attempt_completions',
      'id, source, attempt_id, resource_key, completed_at',
      'user_id',
      userId,
      'completed_at',
    ),
    fetchOptionalTable(
      supabase,
      'learning_item_results',
      'source, attempt_id, item_key, points_awarded, points_max, part, practice_mode, exam_id, exam_number',
      'user_id',
      userId,
      'answered_at',
    ),
  ]);

  if (estRes.error && estRes.error.code !== '42P01') throw estRes.error;
  if (puntRes.error && puntRes.error.code !== '42P01') throw puntRes.error;
  if (attemptsRes.error) throw attemptsRes.error;
  if (completionsRes.error) throw completionsRes.error;
  if (itemsRes.error) throw itemsRes.error;

  const estadisticas = estRes.data || [];
  const puntuaciones = puntRes.data || [];

  const partIds = [...new Set(estadisticas.map((r) => r.parte_id).filter(Boolean))];
  const examIds = [
    ...new Set([
      ...puntuaciones.map((r) => r.examen_id),
      ...(attemptsRes.data || []).map((r) => r.exam_id),
    ].filter(Boolean)),
  ];
  const preguntaIds = [...new Set(estadisticas.map((r) => r.pregunta_id).filter(Boolean))];

  const [partsResult, examsResult, preguntaLevel] = await Promise.all([
    partIds.length
      ? supabase.from('levels_partes').select('id, nombre_parte').in('id', partIds)
      : Promise.resolve({ data: [] }),
    examIds.length
      ? supabase.from('levels_examenes').select('id, nombre').in('id', examIds)
      : Promise.resolve({ data: [] }),
    fetchPreguntaLevelMap(supabase, preguntaIds),
  ]);

  const partNames = {};
  (partsResult.data || []).forEach((p) => {
    partNames[p.id] = formatLevelsPartDisplayName(p.nombre_parte);
  });

  const examNames = {};
  (examsResult.data || []).forEach((e) => {
    examNames[e.id] = e.nombre || 'Exam';
  });

  return {
    estadisticas,
    puntuaciones,
    storedAttempts: attemptsRes.data || [],
    completions: completionsRes.data || [],
    itemResults: itemsRes.data || [],
    partNames,
    examNames,
    preguntaLevel,
    sources: {
      attemptsTableMissing: Boolean(attemptsRes.missing),
      completionsTableMissing: Boolean(completionsRes.missing),
      itemsTableMissing: Boolean(itemsRes.missing),
    },
  };
}
