'use client';

import { useEffect, useState } from 'react';
import { canUseNativeAppleSignIn } from '@/lib/nativeAppleAuth';

export default function AppleSignInButton({ disabled = false, busy = false, onPress }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(canUseNativeAppleSignIn());
  }, []);

  if (!ready) return null;

  return (
    <button
      type="button"
      className="login-page__apple"
      disabled={disabled || busy}
      onClick={() => {
        if (disabled || busy) return;
        onPress?.();
      }}
    >
      <span className="login-page__apple-icon" aria-hidden>
        <svg viewBox="0 0 18 18" width="18" height="18">
          <path
            fill="currentColor"
            d="M14.7 9.6c0-2.1 1.7-3.1 1.8-3.2-1-1.4-2.5-1.6-3-1.7-1.3-.1-2.5.8-3.1.8-.7 0-1.6-.7-2.7-.7-1.4 0-2.7.8-3.4 2.1-1.5 2.5-.4 6.3 1 8.4.7 1 1.5 2.1 2.6 2.1 1 0 1.4-.7 2.7-.7s1.6.7 2.7.6c1.1 0 1.8-1 2.5-2 .8-1.1 1.1-2.2 1.1-2.3-.1 0-2.2-.8-2.2-3.4zM12.6 3.7c.6-.7 1-1.7.9-2.7-.9 0-1.9.6-2.5 1.3-.6.6-1.1 1.6-.9 2.6 1 .1 1.9-.5 2.5-1.2z"
          />
        </svg>
      </span>
      {busy ? 'Abriendo Apple…' : 'Continuar con Apple'}
    </button>
  );
}
