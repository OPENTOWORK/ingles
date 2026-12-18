'use client';

import dynamic from 'next/dynamic';
import { useClientMounted } from '@/hooks/useClientMounted';

const MicrosoftClarity = dynamic(() => import('@/components/analytics/MicrosoftClarity'), {
  ssr: false,
});
const MetaPixel = dynamic(() => import('@/components/analytics/MetaPixel'), {
  ssr: false,
});
const GoogleAnalytics = dynamic(() => import('@/components/analytics/GoogleAnalytics'), {
  ssr: false,
});
const MetaSubscribePixel = dynamic(() => import('@/components/analytics/MetaSubscribePixel'), {
  ssr: false,
});

export default function ClientAnalyticsLoader({
  clarityEnabled,
  clarityProjectId,
  pixelEnabled,
  pixelId,
  analyticsEnabled,
  marketingEnabled,
}) {
  const mounted = useClientMounted();
  if (!mounted) return null;

  return (
    <>
      <GoogleAnalytics analyticsEnabled={analyticsEnabled} marketingEnabled={marketingEnabled} />
      <MicrosoftClarity enabled={clarityEnabled} projectId={clarityProjectId} />
      <MetaPixel enabled={pixelEnabled} pixelId={pixelId} />
      <MetaSubscribePixel />
    </>
  );
}
