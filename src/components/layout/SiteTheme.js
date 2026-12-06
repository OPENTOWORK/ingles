'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  DECORATED_SITE_THEMES,
  DEFAULT_SITE_THEME,
  activeSiteTheme,
  isSiteThemedPath,
  siteThemeClass,
} from '@/lib/siteTheme';
import { loadSiteTheme, useSiteTheme } from '@/hooks/useSiteTheme';

/** setTimeout no admite más de ~24,8 días. */
const MAX_TIMER_MS = 2147483647;

const BAT_PATH =
  'M32 8L34.6 3.5L35.8 9Q46 2.5 63 8.5Q56 11.5 55 19Q50 14.5 45 19.5Q41 14.5 36.5 20Q34.5 24.5 32 25.5Q29.5 24.5 27.5 20Q23 14.5 19 19.5Q14 14.5 9 19Q8 11.5 1 8.5Q18 2.5 28.2 9L29.4 3.5Z';

const BATS = [
  { top: '14vh', size: 46, duration: 6.4, delay: 0.3 },
  { top: '27vh', size: 32, duration: 7.4, delay: 1 },
  { top: '8vh', size: 24, duration: 8.2, delay: 1.8 },
];

/** Lo que tarda el último murciélago en cruzar la pantalla. */
const BATS_FLIGHT_MS = 10500;

const FLAKE_ARM = 'M12 2v20M9 3.8l3 2.7 3-2.7M9 20.2l3-2.7 3 2.7';

/** Nieve suave en bucle mientras el tema Navidad está activo en la home. */
const FLAKES = [
  { left: 2, size: 14, duration: 11, delay: 0, drift: 24, soft: true },
  { left: 8, size: 10, duration: 13.5, delay: 1.4, drift: -16, soft: false },
  { left: 14, size: 18, duration: 10.2, delay: 2.8, drift: 20, soft: true },
  { left: 21, size: 11, duration: 12.4, delay: 0.6, drift: -22, soft: false },
  { left: 28, size: 15, duration: 11.6, delay: 3.5, drift: 18, soft: true },
  { left: 35, size: 9, duration: 14, delay: 1.1, drift: -12, soft: false },
  { left: 42, size: 17, duration: 10.8, delay: 4.2, drift: 26, soft: true },
  { left: 49, size: 12, duration: 12.8, delay: 2.2, drift: -20, soft: false },
  { left: 56, size: 16, duration: 11.1, delay: 0.3, drift: 14, soft: true },
  { left: 63, size: 10, duration: 13.2, delay: 3.1, drift: -24, soft: false },
  { left: 70, size: 19, duration: 10.5, delay: 1.7, drift: 22, soft: true },
  { left: 77, size: 12, duration: 12.1, delay: 4.6, drift: -15, soft: false },
  { left: 84, size: 15, duration: 11.4, delay: 0.9, drift: 19, soft: true },
  { left: 90, size: 9, duration: 13.8, delay: 2.5, drift: -18, soft: false },
  { left: 96, size: 13, duration: 11.9, delay: 3.8, drift: 16, soft: true },
];

/** Una sola pasada por pestaña, y nada si el sistema pide reducir el movimiento. */
function useOncePerTab(sessionKey, durationMs) {
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    try {
      if (window.sessionStorage.getItem(sessionKey)) return;
      window.sessionStorage.setItem(sessionKey, '1');
    } catch {
      return;
    }
    setRunning(true);
  }, [sessionKey]);

  useEffect(() => {
    if (!running) return undefined;
    const timer = window.setTimeout(() => setRunning(false), durationMs);
    return () => window.clearTimeout(timer);
  }, [running, durationMs]);

  return running;
}

function HalloweenBats() {
  const flying = useOncePerTab('dralo-halloween-2026-bats', BATS_FLIGHT_MS);
  if (!flying) return null;

  return (
    <div className="halloween-bats" aria-hidden="true">
      {BATS.map(({ top, size, duration, delay }) => (
        <span
          key={top}
          className="halloween-bat"
          style={{ top, width: size, animationDuration: `${duration}s`, animationDelay: `${delay}s` }}
        >
          <svg viewBox="0 0 64 28" fill="currentColor" focusable="false">
            <path d={BAT_PATH} />
          </svg>
        </span>
      ))}
    </div>
  );
}

function ChristmasSnow() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    setEnabled(true);
  }, []);

  if (!enabled) return null;

  return (
    <div className="navidad-snow" aria-hidden="true">
      {FLAKES.map(({ left, size, duration, delay, drift, soft }) => (
        <span
          key={left}
          className={`navidad-flake${soft ? ' navidad-flake--soft' : ''}`}
          style={{
            left: `${left}%`,
            width: size,
            height: size,
            animationDuration: `${duration}s`,
            animationDelay: `${delay}s`,
            '--navidad-drift': `${drift}px`,
          }}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            focusable="false"
          >
            {[0, 60, 120].map((angle) => (
              <path key={angle} d={FLAKE_ARM} transform={`rotate(${angle} 12 12)`} />
            ))}
          </svg>
        </span>
      ))}
    </div>
  );
}

/** El script del <head> pinta el último tema conocido; esto lo confirma, lo mantiene al navegar y lo quita si vence. */
export default function SiteTheme() {
  const pathname = usePathname() ?? '';
  const state = useSiteTheme();
  const [shown, setShown] = useState(DEFAULT_SITE_THEME);

  useEffect(() => {
    void loadSiteTheme();
  }, []);

  useEffect(() => {
    if (!state.known) return undefined;
    const sync = () => {
      const theme = isSiteThemedPath(pathname) ? activeSiteTheme(state) : DEFAULT_SITE_THEME;
      const root = document.documentElement;
      DECORATED_SITE_THEMES.forEach((id) => root.classList.toggle(siteThemeClass(id), id === theme));
      setShown(theme);
    };

    sync();
    const remaining = state.until ? state.until - Date.now() : 0;
    if (remaining <= 0) return undefined;
    const timer = window.setTimeout(sync, Math.min(remaining + 1000, MAX_TIMER_MS));
    return () => window.clearTimeout(timer);
  }, [pathname, state]);

  if (pathname !== '/') return null;
  if (shown === 'halloween') return <HalloweenBats />;
  if (shown === 'navidad') return <ChristmasSnow />;
  return null;
}
