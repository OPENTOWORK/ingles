'use client';

import { useEffect, useState } from 'react';
import { isNativeIosApp, startNativeAppleSignIn } from '@/lib/nativeAppleAuth';

/**
 * Solo visible en la app iOS (iPhone e iPad). En Android, web y Safari no se monta.
 */
export default function AppleIdentityButton({
  onCredential,
  onUnavailable,
  disabled = false,
}) {
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setVisible(isNativeIosApp());
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      className="login-page__apple"
      disabled={disabled || busy}
      onClick={() => {
        if (disabled || busy) return;
        setBusy(true);
        startNativeAppleSignIn()
          .then(async (payload) => {
            try {
              await onCredential?.(payload);
            } finally {
              setBusy(false);
            }
          })
          .catch((error) => {
            const code = String(error?.code || error?.message || '');
            if (/cancelled|canceled/i.test(code)) {
              setBusy(false);
              return;
            }
            console.error('[apple-identity]', error);
            setBusy(false);
            onUnavailable?.(error);
          });
      }}
    >
      <span className="login-page__apple-icon" aria-hidden>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
          <path d="M16.365 1.43c0 1.14-.42 2.2-1.22 3.02-.86.9-2.28 1.6-3.48 1.5-.14-1.1.44-2.26 1.2-3.04.86-.9 2.34-1.56 3.5-1.48zM20.5 17.2c-.54 1.22-.8 1.76-1.5 2.84-.97 1.5-2.34 3.36-4.04 3.38-1.52.02-1.91-.98-3.98-.97-2.07.01-2.5 1-4.02.98-1.7-.02-3-1.7-3.97-3.2-2.72-4.2-3-9.1-1.32-11.7 1.18-1.82 3.05-2.88 4.8-2.88 1.9 0 3.1 1.02 4.67 1.02 1.52 0 2.45-1.02 4.63-1.02 1.65 0 3.4.9 4.57 2.46-4.02 2.2-3.36 7.94.16 9.1z" />
        </svg>
      </span>
      {busy ? 'Abriendo Apple…' : 'Continuar con Apple'}
    </button>
  );
}
