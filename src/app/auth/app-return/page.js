'use client';

import { Suspense, useEffect, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { nativeAppReturnLinks } from '@/lib/nativeGoogleAuth';

function AppReturnInner() {
  const searchParams = useSearchParams();
  const links = useMemo(
    () => nativeAppReturnLinks(searchParams.toString()),
    [searchParams],
  );

  useEffect(() => {
    const android = /Android/i.test(window.navigator.userAgent || '');
    window.location.replace(android ? links.intentUrl : links.appUrl);
  }, [links]);

  return (
    <main
      style={{
        maxWidth: 440,
        margin: '6rem auto',
        padding: '2rem',
        textAlign: 'center',
        fontFamily: "var(--font-landing), 'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif",
      }}
    >
      <h1 style={{ fontSize: '1.4rem', marginBottom: '0.75rem' }}>Volviendo a Dralo</h1>
      <p style={{ color: '#4a4769', lineHeight: 1.5 }}>
        El acceso con Google ya está listo. Si la app no se abre sola, pulsa el botón.
      </p>
      <p style={{ marginTop: '1.5rem' }}>
        <a
          href={links.intentUrl}
          style={{
            display: 'inline-block',
            padding: '0.85rem 1.25rem',
            borderRadius: 999,
            background: '#6a4be8',
            color: '#fff',
            fontWeight: 700,
            textDecoration: 'none',
          }}
        >
          Abrir Dralo
        </a>
      </p>
    </main>
  );
}

export default function AppReturnPage() {
  return (
    <Suspense
      fallback={
        <main style={{ margin: '6rem auto', textAlign: 'center' }}>
          <h1>Volviendo a Dralo</h1>
        </main>
      }
    >
      <AppReturnInner />
    </Suspense>
  );
}
