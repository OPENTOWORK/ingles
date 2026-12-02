'use client';

import GuestExerciseGate from '@/components/exercises/GuestExerciseGate';
import { trainingAuthHrefs } from '@/lib/trainingGuestSample';

const COPY = {
  result: {
    title: 'Create an account to save this result',
    body: 'You can keep reading your feedback. A free account saves your progress and unlocks weekly missions and your Mastery Score.',
  },
  locked: {
    title: 'This exercise needs an account',
    body: 'Each subcategory has one exercise you can try for free. Create an account to continue with this one.',
  },
};

export default function TrainingGuestPrompt({
  open,
  reason = 'locked',
  destination = '/training/',
  onClose,
}) {
  const copy = COPY[reason] || COPY.locked;
  const links = trainingAuthHrefs(destination);
  return (
    <GuestExerciseGate
      open={open}
      variant="brand"
      title={copy.title}
      body={copy.body}
      primaryHref={links.registerHref}
      primaryLabel="Create an account"
      secondaryHref={links.loginHref}
      secondaryLabel="Log in"
      onClose={onClose}
    />
  );
}
