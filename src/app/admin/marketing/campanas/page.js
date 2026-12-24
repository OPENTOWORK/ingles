'use client';

import MarketingShell from '@/components/marketing/MarketingShell';
import MarketingOperationsPanel from '@/components/marketing/MarketingOperationsPanel';

export default function AdminMarketingCampanasPage() {
  return (
    <MarketingShell title="Campañas" subtitle="Registros, pago e inversión por campaña y anuncio.">
      <MarketingOperationsPanel section="campaigns" />
    </MarketingShell>
  );
}
