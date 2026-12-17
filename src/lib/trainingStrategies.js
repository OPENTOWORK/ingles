import source from '@/data/trainingStrategies.json' with { type: 'json' };

const lessons = new Map(source.lessons.map((lesson) => [lesson.sourceLessonId, lesson]));

/** Theory for one published lesson. Exercises that share the lesson code share these blocks. */
export function trainingStrategyBlocks(lessonCode) {
  const lesson = lessons.get(String(lessonCode || ''));
  return lesson?.blocks || [];
}

export function trainingStrategyLessonIds() {
  return [...lessons.keys()];
}
