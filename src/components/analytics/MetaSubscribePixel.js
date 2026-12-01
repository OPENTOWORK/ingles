'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useMountedSearchParams } from '@/hooks/useMountedSearchParams';
import { fireSubscribePixel } from '@/lib/meta/browser';

/** El píxel de Subscribe sale al volver de Stripe, con el event_id que ya envió el webhook. */
export default function MetaSubscribePixel() {
  const pathname = usePathname();
  const searchParams = useMountedSearchParams();

  useEffect(() => {
    const success = searchParams.get('checkout') === 'success' || searchParams.get('pago') === 'ok';
    const sessionId = searchParams.get('session_id');
    if (!success || !sessionId) return undefined;
    void fireSubscribePixel(sessionId);
    return undefined;
  }, [pathname, searchParams]);

  return null;
}
