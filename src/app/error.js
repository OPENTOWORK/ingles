'use client';

import { useEffect } from 'react';
import { reportClientError } from '@/lib/reportClientError';

export default function Error({ error, reset }) {
  useEffect(() => {
    reportClientError(error);
  }, [error]);

  return (
    <main
      style={{
        minHeight: '70vh',
        display: 'grid',
        placeItems: 'center',
        padding: '1.5rem',
        textAlign: 'center',
        background: '#FFFFFF',
        color: '#1f1630',
        fontFamily: "var(--font-exercise), Montserrat, 'Segoe UI', sans-serif",
      }}
    >
      <div style={{ maxWidth: '32rem' }}>
        <h1 style={{ color: '#734A91', fontSize: '1.8rem', margin: '0 0 0.75rem' }}>
          Algo no ha salido bien
        </h1>
        <p style={{ margin: '0 0 1.25rem', lineHeight: 1.55 }}>
          No hemos podido mostrar esta página. Puedes reintentarlo.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          style={{
            background: '#734A91',
            color: '#FFFFFF',
            border: 0,
            borderRadius: '999px',
            padding: '0.75rem 1.25rem',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Reintentar
        </button>
      </div>
    </main>
  );
}
