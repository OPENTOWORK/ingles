'use client';

import { useEffect } from 'react';
import { reportClientError } from '@/lib/reportClientError';

/** Errores que no captura el error boundary, por ejemplo al restaurar la página. */
export default function ClientErrorListener() {
  useEffect(() => {
    const onError = (event) => {
      reportClientError(event?.error || event?.message);
    };
    const onRejection = (event) => {
      reportClientError(event?.reason);
    };
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, []);

  return null;
}
