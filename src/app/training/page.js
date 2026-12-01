import { Suspense } from 'react';
import TrainingHomeClient from './TrainingHomeClient';

export const dynamic = 'force-dynamic';

export default function TrainingPage() {
  return (
    <Suspense fallback={null}>
      <TrainingHomeClient />
    </Suspense>
  );
}
