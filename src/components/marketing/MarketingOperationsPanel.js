'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/utils/supabaseClient';
import { buildClientApiUrl } from '@/utils/clientApiUrl';
import RouteLoadingMascot from '@/components/RouteLoadingMascot';
import styles from './MarketingShell.module.css';

const LOAD_TIMEOUT_MS = 20000;

function euros(value) {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function whenLabel(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function monthName(key) {
  if (!key || key === 'all') return 'Todo el histórico';
  const [year, month] = String(key).split('-').map(Number);
  if (!year || !month) return key;
  const label = new Date(Date.UTC(year, month - 1, 15)).toLocaleDateString('es-ES', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function pct(value) {
  return `${Number(value || 0).toLocaleString('es-ES', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;
}

function deltaLabel(current, previous) {
  const now = Number(current) || 0;
  const before = Number(previous) || 0;
  const diff = now - before;
  const sign = diff > 0 ? '+' : '';
  return `${sign}${diff} frente al periodo anterior (${before})`;
}

function MonthControl({ month, months, onChange }) {
  return (
    <label className={styles.monthLabel}>
      Mes
      <select
        className={styles.monthSelect}
        value={month || 'all'}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="all">Todo el histórico</option>
        {(months || []).map((key) => (
          <option key={key} value={key}>{monthName(key)}</option>
        ))}
      </select>
    </label>
  );
}

function Stat({ label, value, hint }) {
  return (
    <article className={styles.stat}>
      <p className={styles.statLabel}>{label}</p>
      <p className={styles.statValue}>{value}</p>
      {hint ? <p className={styles.statHint}>{hint}</p> : null}
    </article>
  );
}

function Funnel({ steps }) {
  const max = Math.max(1, ...steps.map((step) => step.count));
  return (
    <div className={styles.funnel}>
      {steps.map((step) => (
        <div key={step.key} className={styles.funnelRow}>
          <div className={styles.funnelMeta}>
            <span>{step.label}</span>
            <strong>
              {step.count} · {pct(step.rateFromStart)}
            </strong>
          </div>
          <div className={styles.funnelTrack}>
            <span style={{ width: `${Math.round((step.count / max) * 100)}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function Definitions({ report }) {
  const defs = report?.definitions || {};
  const period = !report?.month || report.month === 'all'
    ? 'Todo el histórico'
    : monthName(report.month);
  return (
    <div className={styles.card}>
      <p className={styles.lead}>Periodo: {period}. Cada cifra indica qué cuenta y qué deja fuera.</p>
      <ul className={styles.definitionList}>
        {Object.values(defs).map((item) => (
          <li key={item.label}>
            <strong>{item.value}</strong> {item.label}. {item.detail}
          </li>
        ))}
      </ul>
      <p className={styles.meta}>
        Gestión de usuarios lista {defs.directoryTotal?.value ?? '—'} cuentas.
        Marketing usa {defs.marketingAccounts?.value ?? '—'} tras excluir {defs.internalExcluded?.value ?? '—'} internas o de prueba.
      </p>
    </div>
  );
}

function SpendForm({ month, onSaved }) {
  const [platform, setPlatform] = useState('meta');
  const [campaign, setCampaign] = useState('');
  const [spend, setSpend] = useState('');
  const [status, setStatus] = useState('');

  async function save(event) {
    event.preventDefault();
    setStatus('Guardando…');
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      const res = await fetch(buildClientApiUrl('/api/admin/marketing/spend'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({
          month: month && month !== 'all' ? month : new Date().toISOString().slice(0, 7),
          platform,
          campaign,
          spend: Number(spend),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus(json.error || 'No se pudo guardar.');
        return;
      }
      setStatus('Inversión guardada.');
      setSpend('');
      onSaved?.();
    } catch {
      setStatus('No se pudo guardar.');
    }
  }

  return (
    <form className={styles.spendForm} onSubmit={save}>
      <p className={styles.lead}>Inversión publicitaria manual</p>
      <label>
        Plataforma
        <select value={platform} onChange={(event) => setPlatform(event.target.value)}>
          <option value="meta">Meta</option>
          <option value="google">Google</option>
        </select>
      </label>
      <label>
        Campaña
        <input value={campaign} onChange={(event) => setCampaign(event.target.value)} placeholder="utm_campaign, opcional" />
      </label>
      <label>
        Importe €
        <input value={spend} onChange={(event) => setSpend(event.target.value)} inputMode="decimal" required />
      </label>
      <button type="submit" className={styles.moreButton}>Guardar inversión</button>
      {status ? <p className={styles.meta}>{status}</p> : null}
    </form>
  );
}

export default function MarketingOperationsPanel({ section }) {
  const monthEnabled = section !== 'roi';
  const [month, setMonth] = useState(section === 'journey' ? 'latest' : 'all');
  const [journeyLimit, setJourneyLimit] = useState(80);
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const hasReport = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), LOAD_TIMEOUT_MS);

    async function load() {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData?.session?.access_token;
        const monthQuery = monthEnabled ? `month=${encodeURIComponent(month)}&` : '';
        const res = await fetch(
          buildClientApiUrl(`/api/admin/marketing/operations?${monthQuery}section=${encodeURIComponent(section)}&t=${Date.now()}`),
          {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
            credentials: 'include',
            cache: 'no-store',
            signal: controller.signal,
          },
        );
        const json = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok) {
          setError(json.error || 'No se pudieron cargar las métricas.');
          if (!hasReport.current) setReport(null);
          return;
        }
        hasReport.current = true;
        setError('');
        setReport(json);
      } catch (err) {
        if (cancelled) return;
        const timedOut = err?.name === 'AbortError';
        setError(timedOut
          ? 'La carga ha tardado demasiado. Reinténtalo.'
          : 'No se pudieron cargar las métricas.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    hasReport.current = false;
    setLoading(true);
    setError('');
    load();
    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(timeout);
    };
  }, [month, monthEnabled, section, reloadKey]);

  const selectedMonth = month === 'latest' ? (report?.month || 'all') : month;
  const retry = () => setReloadKey((value) => value + 1);

  if (loading) return <RouteLoadingMascot label="Cargando métricas…" variant={5} />;
  if (error && !report) {
    return (
      <div className={styles.card}>
        <p className={styles.error}>{error}</p>
        <button type="button" className={styles.moreButton} onClick={retry}>Reintentar</button>
      </div>
    );
  }
  if (!report) return null;

  const monthControl = monthEnabled ? (
    <MonthControl month={selectedMonth} months={report.months || []} onChange={(next) => {
      setJourneyLimit(80);
      setMonth(next);
    }} />
  ) : null;

  if (section === 'acquisition') {
    return (
      <section className={styles.stack}>
        <Definitions report={report} />
        <div className={styles.card}>
          <div className={styles.toolbar}>
            <p className={styles.lead}>Canal atribuido de cada registro. No incluye el origen declarado.</p>
            {monthControl}
          </div>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Canal atribuido</th>
                <th>Registros</th>
                <th>Pago real</th>
              </tr>
            </thead>
            <tbody>
              {(report.acquisition || []).map((row) => (
                <tr key={row.source}>
                  <td>{row.source}</td>
                  <td>{row.accounts}</td>
                  <td>{row.paying}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className={styles.card}>
          <p className={styles.lead}>Origen declarado en «¿Cómo conociste Dralo?»</p>
          <p className={styles.meta}>Respaldo del formulario de bienvenida. Se muestra aparte de la atribución UTM.</p>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Origen declarado</th>
                <th>Respuestas</th>
              </tr>
            </thead>
            <tbody>
              {(report.declaredAcquisition || []).map((row) => (
                <tr key={row.source}>
                  <td>{row.source}</td>
                  <td>{row.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className={styles.card}>
          <p className={styles.lead}>Registro a registro</p>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Cuenta</th>
                <th>Atribuido</th>
                <th>Declarado</th>
              </tr>
            </thead>
            <tbody>
              {(report.registrations || []).slice(0, 80).map((row) => (
                <tr key={row.userId}>
                  <td>
                    <Link href={`/admin/usuarios/${row.userId}/`}>{row.email || row.userId}</Link>
                  </td>
                  <td>{row.attributed?.label || 'Sin atribuir'}</td>
                  <td>{row.declared || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  if (section === 'campaigns') {
    return (
      <section className={styles.stack}>
        <Definitions report={report} />
        <div className={styles.card}>
          <div className={styles.toolbar}>
            <p className={styles.lead}>Registros agrupados por campaña y anuncio.</p>
            {monthControl}
          </div>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Campaña</th>
                <th>Anuncio</th>
                <th>Registros</th>
                <th>Pago real</th>
                <th>Coste</th>
              </tr>
            </thead>
            <tbody>
              {(report.campaigns || []).map((row) => (
                <tr key={`${row.campaign}-${row.ad}`}>
                  <td>{row.campaignLabel}</td>
                  <td>{row.adLabel}</td>
                  <td>{row.signups}</td>
                  <td>{row.paid}</td>
                  <td>{row.spendEur == null ? 'sin datos de inversión' : euros(row.spendEur)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className={styles.card}>
          <SpendForm month={selectedMonth} onSaved={retry} />
        </div>
      </section>
    );
  }

  if (section === 'journey') {
    const rows = report.journeys || [];
    const visibleRows = rows.slice(0, journeyLimit);
    return (
      <section className={styles.card}>
        <div className={styles.toolbar}>
          <p className={styles.lead}>Recorrido agrupado por usuario o sesión. Las visitas idénticas del mismo minuto se cuentan una vez.</p>
          {monthControl}
        </div>
        <p className={styles.meta}>
          Periodo: {monthName(selectedMonth)}. {rows.length} recorridos.
        </p>
        {visibleRows.length ? (
          <ul className={styles.journeyList}>
            {visibleRows.map((row) => (
              <li key={row.id} className={styles.journeyItem}>
                <div className={styles.journeyHead}>
                  <strong>{row.source}</strong>
                  <span>{whenLabel(row.when)}</span>
                  <span>{row.visits} visita{row.visits === 1 ? '' : 's'}</span>
                  {row.account && row.userId ? (
                    <Link href={`/admin/usuarios/${row.userId}/`}>Cuenta creada</Link>
                  ) : null}
                </div>
                <p>{row.steps?.length ? row.steps.join(' → ') : 'Sin páginas registradas'}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.meta}>Todavía no hay recorridos en este periodo.</p>
        )}
        {rows.length > visibleRows.length ? (
          <button type="button" className={styles.moreButton} onClick={() => setJourneyLimit((current) => current + 80)}>
            Ver más ({rows.length - visibleRows.length} restantes)
          </button>
        ) : null}
      </section>
    );
  }

  if (section === 'conversions') {
    const conv = report.conversions || {};
    return (
      <section className={styles.stack}>
        <Definitions report={report} />
        <div className={styles.card}>
          <div className={styles.toolbar}>
            <p className={styles.lead}>De FREE a PLUS, por canal atribuido.</p>
            {monthControl}
          </div>
          <Funnel steps={report.funnel || []} />
          <p className={styles.meta}>
            En el periodo: {conv.free ?? 0} siguen en FREE, {conv.plus ?? 0} tienen PLUS u otro plan, {conv.paid ?? 0} tienen pago real.
          </p>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Canal</th>
                <th>Registros</th>
                <th>PLUS u otro</th>
                <th>Pago real</th>
              </tr>
            </thead>
            <tbody>
              {(conv.byChannel || []).map((row) => (
                <tr key={row.channel}>
                  <td>{row.channel}</td>
                  <td>{row.accounts}</td>
                  <td>{row.plus}</td>
                  <td>{row.paid}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  if (section === 'roi') {
    const roi = report.roi || {};
    const plus = roi.plusBreakdown || {};
    return (
      <section className={styles.stack}>
        <Definitions report={report} />
        <div className={styles.stats}>
          <Stat
            label="Ingreso mensual de pagos reales"
            value={euros(roi.monthlyRevenueEur)}
            hint="Solo suscripciones Stripe o Apple activas. Founding y concesiones no suman."
          />
          <Stat label="Pagos reales" value={roi.payingCustomers ?? 0} />
          <Stat
            label="Inversión"
            value={roi.adSpendEur == null ? 'sin datos de inversión' : euros(roi.adSpendEur)}
          />
          <Stat
            label="ROI"
            value={roi.roi == null ? 'sin datos de inversión' : `${roi.roi}%`}
            hint={roi.costPerSignup == null ? 'Sin coste por registro' : `${euros(roi.costPerSignup)} por registro`}
          />
        </div>
        <div className={styles.card}>
          <p className={styles.lead}>De dónde sale cada PLUS</p>
          <p className={styles.meta}>
            El filtro de Gestión de usuarios etiqueta Plan PLUS · Stripe a todas las cuentas premium.
            Aquí se separan: pago Stripe {plus.stripe ?? 0}, pago Apple {plus.apple ?? 0}, founding {plus.founding ?? 0},
            oferta de lanzamiento {plus.proLaunch ?? 0}, concesión gratuita {plus.friendly ?? 0}, sin pago activo {plus.manual ?? 0}.
          </p>
        </div>
        <div className={styles.card}>
          <SpendForm month={report.months?.[0] || new Date().toISOString().slice(0, 7)} onSaved={retry} />
        </div>
      </section>
    );
  }

  const dash = report.dashboard || {};
  const comparison = dash.comparison || {};
  return (
    <section className={styles.stack}>
      <Definitions report={report} />
      <div className={styles.toolbar}>{monthControl}</div>
      <div className={styles.stats}>
        <Stat
          label="Visitas"
          value={dash.visits ?? 0}
          hint={`Periodo ${monthName(selectedMonth)}. ${deltaLabel(comparison.visits, comparison.previousVisits)}`}
        />
        <Stat
          label="Registros"
          value={dash.accounts ?? 0}
          hint={`${pct(dash.visitToAccount)} de las visitas. ${deltaLabel(comparison.accounts, comparison.previousAccounts)}`}
        />
        <Stat
          label="Pago real en esos registros"
          value={dash.paying ?? 0}
          hint={`${pct(dash.accountToPaying)} de los registros`}
        />
        <Stat
          label="Ingreso mensual"
          value={euros(dash.monthlyRevenueEur)}
          hint="Solo pagos Stripe o Apple activos"
        />
      </div>
      <div className={styles.card}>
        <p className={styles.lead}>Embudo del periodo</p>
        <Funnel steps={report.funnel || []} />
      </div>
    </section>
  );
}
