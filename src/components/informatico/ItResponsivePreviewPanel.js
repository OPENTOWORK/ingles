'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  IT_PREVIEW_ROLE_OPTIONS,
  appendItPreviewParams,
  getDefaultItPreviewPathForRole,
  getItPreviewNavSummary,
  getItPreviewPresetsForRole,
  isItPreviewPathAccessible,
} from '@/lib/itPreviewRole';
import { STRIPE_OPEN_MESSAGE, isStripeHostedUrl } from '@/lib/stripe/redirect';

const DEVICES = [
  { id: 'mobile', label: 'Móvil', width: 390, height: 844, bezel: 'rounded-[2rem] border-[10px]' },
  {
    id: 'tablet',
    label: 'Tablet',
    width: 768,
    height: 1024,
    bezel: 'rounded-[1.25rem] border-[12px]',
  },
];

const APP_DEVICES = [
  {
    id: 'ios',
    platform: 'ios',
    label: 'Apple',
    width: 390,
    height: 844,
    bezel: 'rounded-[2.6rem] border-[11px]',
  },
  {
    id: 'android',
    platform: 'android',
    label: 'Android',
    width: 412,
    height: 892,
    bezel: 'rounded-[1.5rem] border-[8px]',
  },
];

function StoreChrome({ platform }) {
  if (platform === 'ios') {
    return (
      <div className="pointer-events-none absolute inset-0 z-10" aria-hidden>
        <div className="absolute left-0 right-0 top-0 flex h-[54px] items-end justify-between px-7 pb-1.5 text-[13px] font-semibold text-slate-900">
          <span>9:41</span>
          <span className="mb-0.5 h-2.5 w-6 rounded-[3px] border border-slate-900" />
        </div>
        <div className="absolute left-1/2 top-[11px] h-[34px] w-[118px] -translate-x-1/2 rounded-full bg-slate-900" />
        <div className="absolute bottom-2 left-1/2 h-[5px] w-[132px] -translate-x-1/2 rounded-full bg-slate-900/75" />
      </div>
    );
  }

  if (platform === 'android') {
    return (
      <div className="pointer-events-none absolute inset-0 z-10" aria-hidden>
        <div className="absolute left-0 right-0 top-0 flex h-8 items-center justify-between px-4 text-[12px] font-medium text-slate-900">
          <span>9:41</span>
          <span className="h-2.5 w-5 rounded-[2px] border border-slate-800" />
        </div>
        <div className="absolute left-1/2 top-2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-slate-900" />
        <div className="absolute bottom-1.5 left-1/2 h-1 w-24 -translate-x-1/2 rounded-full bg-slate-800/80" />
      </div>
    );
  }

  return null;
}

function normalizePath(input = '') {
  const trimmed = String(input || '').trim();
  if (!trimmed) return '/';
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const url = new URL(trimmed);
      if (typeof window !== 'undefined' && url.origin === window.location.origin) {
        return `${url.pathname}${url.search}${url.hash}` || '/';
      }
      return trimmed;
    } catch {
      return '/';
    }
  }
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

const PLAN_VIEWS = [
  { id: 'plus', label: 'Vista plan Plus' },
  { id: 'free', label: 'Vista plan Free' },
];

function PlanViewButtons({ value, onChange }) {
  return (
    <div className="flex flex-wrap justify-end gap-1.5" role="group" aria-label="Vista del plan">
      {PLAN_VIEWS.map((option) => {
        const active = value === option.id;
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.id)}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              active
                ? 'border-slate-800 bg-slate-800 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function DevicePreview({ device, src, reloadToken, planView = '', onPlanView }) {
  const containerRef = useRef(null);
  const [scale, setScale] = useState(1);

  const updateScale = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const padding = 8;
    const availableWidth = Math.max(120, el.clientWidth - padding);
    const availableHeight = Math.max(200, el.clientHeight - padding);
    const scaleW = availableWidth / device.width;
    const scaleH = availableHeight / device.height;
    setScale(Math.min(1, scaleW, scaleH));
  }, [device.width, device.height]);

  useEffect(() => {
    updateScale();
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [updateScale]);

  const frameWidth = device.width * scale;
  const frameHeight = device.height * scale;

  return (
    <div className="flex min-h-0 flex-1 flex-col rounded-xl border border-slate-200 bg-slate-100/80 p-3">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-slate-900">{device.label}</p>
          <p className="text-xs text-slate-500">
            {device.width} × {device.height}px
            {scale < 1 ? ` · escala ${Math.round(scale * 100)}%` : ''}
          </p>
        </div>
        {onPlanView ? <PlanViewButtons value={planView} onChange={onPlanView} /> : null}
      </div>

      <div ref={containerRef} className="flex flex-1 items-start justify-center overflow-auto pb-2">
        <div
          className={`relative shrink-0 overflow-hidden border-slate-900 bg-slate-900 shadow-2xl ${device.bezel}`}
          style={{ width: frameWidth, height: frameHeight }}
        >
          <div
            className="absolute left-0 top-0"
            style={{
              width: device.width,
              height: device.height,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
            }}
          >
            {device.id === 'mobile' ? (
              <div
                className="pointer-events-none absolute left-1/2 top-2 z-10 h-1.5 w-16 -translate-x-1/2 rounded-full bg-slate-700"
                aria-hidden
              />
            ) : null}
            <StoreChrome platform={device.platform} />
            <iframe
              key={`${device.id}-${planView ? 'account' : 'visitor'}-${src}`}
              title={`Vista ${device.label}`}
              src={src}
              {...(planView ? {} : { credentialless: '' })}
              width={device.width}
              height={device.height}
              className="block bg-white"
              style={{ border: 'none' }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ItResponsivePreviewPanel({ variant = 'web' }) {
  const appPreview = variant === 'app';
  const rootRef = useRef(null);
  const [previewRoleId, setPreviewRoleId] = useState('student');
  const [path, setPath] = useState(appPreview ? '/login' : '/niveles/b2');
  const [draftPath, setDraftPath] = useState(appPreview ? '/login' : '/niveles/b2');
  const [reloadToken, setReloadToken] = useState(0);
  const [showTabletLandscape, setShowTabletLandscape] = useState(false);
  const [previewPlan, setPreviewPlan] = useState('');

  const presetRoutes = useMemo(
    () => getItPreviewPresetsForRole(previewRoleId),
    [previewRoleId],
  );

  const navSummary = useMemo(() => getItPreviewNavSummary(previewRoleId), [previewRoleId]);

  const previewPath = useMemo(() => normalizePath(path), [path]);

  const previewUrlFor = useCallback(
    (platform = '') => {
      if (typeof window === 'undefined') return previewPath;
      const base = /^https?:\/\//i.test(previewPath)
        ? previewPath
        : `${window.location.origin}${previewPath}`;
      return appendItPreviewParams(base, {
        roleId: previewRoleId,
        reloadToken,
        app: appPreview,
        platform,
        plan: previewPlan,
      });
    },
    [previewPath, previewRoleId, reloadToken, appPreview, previewPlan],
  );

  const previewUrl = previewUrlFor(appPreview ? 'ios' : '');

  const tabletDevice = useMemo(() => {
    const base = DEVICES.find((d) => d.id === 'tablet');
    if (!showTabletLandscape) return base;
    return { ...base, width: 1024, height: 768, label: 'Tablet (horizontal)' };
  }, [showTabletLandscape]);

  const handlePlanView = useCallback((nextPlan) => {
    setPreviewPlan(nextPlan);
    setReloadToken((token) => token + 1);
  }, []);

  const applyPath = useCallback((nextPath) => {
    const normalized = normalizePath(nextPath);
    setPath(normalized);
    setDraftPath(normalized);
    setReloadToken((t) => t + 1);
  }, []);

  const handleRoleChange = useCallback(
    (nextRoleId) => {
      setPreviewRoleId(nextRoleId);
      setReloadToken((t) => t + 1);
      if (!isItPreviewPathAccessible(path, nextRoleId)) {
        const fallback = getDefaultItPreviewPathForRole(nextRoleId);
        setPath(fallback);
        setDraftPath(fallback);
      }
    },
    [path],
  );

  const reloadPreviews = () => setReloadToken((t) => t + 1);

  useEffect(() => {
    const onMessage = (event) => {
      const data = event.data;
      if (!data || data.type !== STRIPE_OPEN_MESSAGE || !isStripeHostedUrl(data.url)) return;
      const root = rootRef.current;
      if (!root) return;
      const frames = [...root.querySelectorAll('iframe')];
      let owned = false;
      let unreadable = frames.length === 0;
      for (const frame of frames) {
        try {
          if (!frame.contentWindow) unreadable = true;
          else if (frame.contentWindow === event.source) owned = true;
        } catch {
          unreadable = true;
        }
      }
      if (!owned && !unreadable) return;
      const sameSite = event.origin === window.location.origin || event.origin === 'null';
      if (!owned && !sameSite) return;
      window.location.assign(data.url);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const selectedRole =
    IT_PREVIEW_ROLE_OPTIONS.find((option) => option.id === previewRoleId) ||
    IT_PREVIEW_ROLE_OPTIONS[1];

  return (
    <div ref={rootRef} className="space-y-4">
      <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">
          {appPreview ? 'Visualización de la app' : 'Visualización en móvil y tablet'}
        </h2>
        <p className="mt-1 max-w-3xl text-sm text-slate-600">
          {appPreview
            ? 'A la izquierda se ve en Apple y a la derecha en Android. Las dos cargan las mismas pantallas, sin el aviso de instalar y con la barra de cada sistema. Iniciar sesión dentro de un marco no cierra la tuya.'
            : 'Dentro de móvil y tablet puedes iniciar y cerrar sesión con otras cuentas, o quedarte sin sesión. Eso no cierra la tuya. Cada marco tiene su propia sesión. Visitante muestra la web sin login; el resto de roles cambia los menús de esa vista.'}
        </p>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex min-w-[220px] flex-col gap-1 text-sm text-slate-700">
            <span className="font-medium">Rol simulado</span>
            <select
              value={previewRoleId}
              onChange={(e) => handleRoleChange(e.target.value)}
              className="rounded border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              {IT_PREVIEW_ROLE_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <p className="text-xs text-slate-500 sm:pb-2">
            Simulando: <strong className="text-slate-800">{selectedRole.label}</strong>
          </p>
        </div>

        <div className="mt-4 rounded-lg border border-slate-100 bg-slate-50 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Menú visible para este rol
          </p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {navSummary.map((item) => (
              <li
                key={item}
                className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs text-slate-700"
              >
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {presetRoutes.map((preset) => (
            <button
              key={preset.path}
              type="button"
              onClick={() => applyPath(preset.path)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                previewPath === normalizePath(preset.path)
                  ? 'border-slate-800 bg-slate-800 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <form
          className="mt-4 flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            if (!isItPreviewPathAccessible(draftPath, previewRoleId)) {
              window.alert('Esa ruta no está disponible para el rol seleccionado.');
              return;
            }
            applyPath(draftPath);
          }}
        >
          <input
            type="text"
            value={draftPath}
            onChange={(e) => setDraftPath(e.target.value)}
            placeholder="/niveles/b2/exam-mode"
            className="min-w-0 flex-1 rounded border border-slate-200 px-3 py-2 font-mono text-sm"
            spellCheck={false}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className="rounded bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
            >
              Ir
            </button>
            <button
              type="button"
              onClick={reloadPreviews}
              className="rounded border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Recargar
            </button>
            <a
              href={previewUrl}
              target="_blank"
              rel="noreferrer"
              className="rounded border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-sky-700 hover:bg-slate-50"
            >
              Abrir pestaña →
            </a>
          </div>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-600">
          {appPreview ? null : (
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={showTabletLandscape}
                onChange={(e) => setShowTabletLandscape(e.target.checked)}
                className="rounded border-slate-300"
              />
              Tablet en horizontal (1024 × 768)
            </label>
          )}
          <span className="text-xs text-slate-500">Ruta: {previewPath}</span>
        </div>
      </div>

      <div className="grid min-h-[640px] grid-cols-1 gap-4 xl:grid-cols-2">
        {appPreview ? (
          APP_DEVICES.map((device) => (
            <DevicePreview
              key={device.id}
              device={device}
              src={previewUrlFor(device.platform)}
              reloadToken={reloadToken}
              planView={previewPlan}
              onPlanView={handlePlanView}
            />
          ))
        ) : (
          <>
            <DevicePreview
              device={DEVICES[0]}
              src={previewUrl}
              reloadToken={reloadToken}
              planView={previewPlan}
              onPlanView={handlePlanView}
            />
            <DevicePreview
              device={tabletDevice}
              src={previewUrl}
              reloadToken={reloadToken}
              planView={previewPlan}
              onPlanView={handlePlanView}
            />
          </>
        )}
      </div>
    </div>
  );
}
