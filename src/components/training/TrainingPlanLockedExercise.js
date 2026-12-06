import Link from 'next/link';
import styles from './TrainingLockedExercise.module.css';

/** Free plan hit the per-structure Training cap — send them to Plus. */
export default function TrainingPlanLockedExercise() {
  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <h1>This level needs Plan Plus</h1>
        <p>
          On Free you can try 2 levels per structure. Upgrade to Plus to open the full Training
          catalogue.
        </p>
        <Link href="/precios/">View plans</Link>
        <Link href="/training/">Back to Training</Link>
      </section>
    </main>
  );
}
