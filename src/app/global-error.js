'use client';

import { useEffect } from 'react';
import { reportClientError } from '@/lib/reportClientError';

export default function GlobalError({ error, reset }) {
  useEffect(() => {
    reportClientError(error, typeof window !== 'undefined' ? window.location.pathname : '');
  }, [error]);

  return (
    <html lang="es">
      <body style={{ margin: 0, background: '#FFFFFF', color: '#1f1630', fontFamily: 'Montserrat, Segoe UI, sans-serif' }}>
        <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '1.5rem', textAlign: 'center' }}>
          <div style={{ maxWidth: '32rem' }}>
            <h1 style={{ color: '#734A91', fontSize: '1.8rem', marginBottom: '0.75rem' }}>Algo no ha salido bien</h1>
            <p style={{ lineHeight: 1.5, marginTop: 0 }}>
              No hemos podido mostrar esta página. Puedes reintentarlo.
            </p>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                marginTop: '0.5rem',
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
      </body>
    </html>
  );
}
