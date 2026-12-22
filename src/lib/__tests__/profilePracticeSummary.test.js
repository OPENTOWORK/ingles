import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildExamStatisticsFromLevels } from '@/lib/examStatisticsFromLevels';

describe('profile overview and exam statistics share one summary', () => {
  it('does not mix item-accuracy statistics rows into completed attempts', () => {
    const summary = buildExamStatisticsFromLevels({
      estadisticas: [
        {
          parte_id: 'part-1',
          pregunta_id: 'q-reading',
          intentos_completados: 72,
          respuestas_evaluadas: 139,
          respuestas_correctas: 32,
          ultimo_porcentaje: 23,
        },
      ],
      puntuaciones: [
        {
          id: 'reading-1',
          examen_id: 'reading-exam-1',
          parte_numero: 1,
          puntuacion: 80,
          correctas: 6,
          total_preguntas: 8,
          created_at: '2026-02-01T12:00:00.000Z',
          score_source: 'skill_practice',
        },
      ],
      examNames: { 'reading-exam-1': 'Examen 2 B2' },
      activityScope: 'standalone',
      timeRange: 'all',
    });

    assert.equal(summary.sections.reading.attempts, 1);
    assert.notEqual(summary.sections.reading.attempts, 72);
    assert.equal(summary.overview.examsCompleted, 0);
  });
});
