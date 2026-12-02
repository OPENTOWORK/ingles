import Link from 'next/link';
import B2FirstExerciseFrame, { exerciseCrumbs } from '@/components/exercises/B2FirstExerciseFrame';
import { B2_FIRST_SKILL_SLOTS, b2FirstExerciseMeta } from '@/data/b2FirstExerciseRoutes';
import { pageMetadata } from '@/lib/siteSeo';

const meta = b2FirstExerciseMeta('hub');

export const metadata = pageMetadata({
  absoluteTitle: `${meta.title} | Dralo`,
  description: meta.description,
  path: meta.path,
  robots: { index: true, follow: true },
});

export default function B2FirstExercisesHubPage() {
  return (
    <B2FirstExerciseFrame
      crumbs={exerciseCrumbs()}
      title="Ejercicios para preparar el B2 First"
      intro="Aquí practicas el B2 First con los ejercicios de Dralo. Reading and Use of English ya está disponible, con sus siete partes. Writing, Listening y Speaking se añadirán en esta misma sección."
      resourceName={meta.title}
      resourceDescription={meta.description}
      resourcePath={meta.path}
    >
      <ul className="b2-first-exercises__list">
        {B2_FIRST_SKILL_SLOTS.map((skill) => (
          <li key={skill.slug}>
            {skill.ready ? (
              <Link href={skill.href}>
                {skill.name}
                <p>Abre la prueba y entra en cada parte para practicar y revisar la explicación.</p>
              </Link>
            ) : (
              <div className="b2-first-exercises__soon">
                {skill.name}
                <p>Próximamente en esta sección.</p>
              </div>
            )}
          </li>
        ))}
      </ul>
    </B2FirstExerciseFrame>
  );
}
