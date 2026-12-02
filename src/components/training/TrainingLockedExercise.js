'use client';

import { useState } from 'react';
import Link from 'next/link';
import TrainingGuestPrompt from '@/components/training/TrainingGuestPrompt';
import styles from './TrainingLockedExercise.module.css';

export default function TrainingLockedExercise({ destination }) {
  const [open, setOpen] = useState(true);

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <h1>This exercise needs an account</h1>
        <p>Each subcategory has one exercise you can try for free.</p>
        <Link href="/training/">Back to Training</Link>
        <button type="button" onClick={() => setOpen(true)}>Create an account</button>
      </section>
      <TrainingGuestPrompt
        open={open}
        reason="locked"
        destination={destination}
        onClose={() => setOpen(false)}
      />
    </main>
  );
}
