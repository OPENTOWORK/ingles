'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useMountedSearchParams } from '@/hooks/useMountedSearchParams';
import { firePurchasePixel, fireSubscribePixel } from '@/lib/meta/browser';

/** Píxel de Subscribe y Purchase al volver de Stripe, con el event_id que ya envió el webhook. */
export default function MetaSubscribePixel() {
  const pathname = usePathname();
  const searchParams = useMountedSearchParams();

  useEffect(() => {
    const success = searchParams.get('checkout') === 'success' || searchParams.get('pago') === 'ok';
    const sessionId = searchParams.get('session_id');
    if (!success || !sessionId) return undefined;
    void fireSubscribePixel(sessionId);
    void firePurchasePixel(sessionId);
    return undefined;
  }, [pathname, searchParams]);

  return null;
}
