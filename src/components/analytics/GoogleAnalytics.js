'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import {
  claimPageView,
  configGoogleTags,
  GA_MEASUREMENT_ID,
  GOOGLE_ADS_ID,
  normalizePagePath,
  sendGaEvent,
} from '@/lib/analytics/googleTag';
import { isIosNativeAppClient } from '@/lib/iosNativeApp';

/**
 * GA4 y Google Ads solo después del consentimiento.
 * Una page_view por ruta: el config no envía otra, y un cambio de query no cuenta.
 */
export default function GoogleAnalytics({
  analyticsEnabled = false,
  marketingEnabled = false,
  measurementId = GA_MEASUREMENT_ID,
  adsId = GOOGLE_ADS_ID,
}) {
  const pathname = usePathname();
  const analytics = analyticsEnabled && Boolean(measurementId) && !isIosNativeAppClient();
  const marketing = marketingEnabled && Boolean(adsId) && !isIosNativeAppClient();

  useEffect(() => {
    if (!analytics && !marketing) return undefined;
    configGoogleTags({ analytics, marketing });
    return undefined;
  }, [analytics, marketing]);

  useEffect(() => {
    if (!analytics) return undefined;
    const path = normalizePagePath(pathname || '/');
    if (!claimPageView(path)) return undefined;
    const origin = window.location.origin;
    sendGaEvent('page_view', {
      page_path: path,
      page_location: `${origin}${path}`,
      page_title: document.title,
    });
    return undefined;
  }, [analytics, pathname]);

  return null;
}
