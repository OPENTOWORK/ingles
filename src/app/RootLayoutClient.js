'use client';

import dynamic from 'next/dynamic';
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { supabase } from '@/utils/supabaseClient';
import { normalizeRoleName, resolveRoleByUserId, peekCachedRoleName } from '@/utils/authRoles';
import { performLogout } from '@/utils/logout';
import { isPublicPath } from '@/utils/publicRoutes';
import { isAbExperimentPath, isMinimalLandingPath } from '@/utils/minimalLandingRoutes';
import { hasStoredSupabaseSession } from '@/utils/peekSupabaseSession';
import { isStudentProfilePreviewPath } from '@/utils/studentProfilePreview';
import { isWritingV3PreviewPath } from '@/utils/writingV3Preview';
import { nextRoleConfirmation } from '@/lib/userRoleResolution';
import { SESSION_HINT_CLASS } from '@/lib/sessionHint';
import { isDraloAppSurface } from '@/lib/draloAppShell';
import { isIosNativeAppClient } from '@/lib/iosNativeApp';
import { capturePwaInstallPrompt } from '@/lib/pwaInstallPrompt';

if (typeof window !== 'undefined') capturePwaInstallPrompt();

const AUTH_FLOW_PATH_PREFIXES = ['/auth/callback', '/auth/app-return', '/auth/confirm'];
import Link from 'next/link';
import DraloTagline from '@/components/DraloTagline';
import FooterReviews from '@/components/site/FooterReviews';
import { useActivityHeartbeat } from '@/hooks/useActivityHeartbeat';
import { isProductiveStudyPath } from '@/lib/userActivity';
import { usePageViewTracker } from '@/hooks/usePageViewTracker';
import { useClarityPageTags } from '@/hooks/useClarityPageTags';
import ClientAnalyticsLoader from '@/components/analytics/ClientAnalyticsLoader';
import VisitorPresence from '@/components/analytics/VisitorPresence';
const GuestCloseRegisterPrompt = dynamic(
  () => import('@/components/auth/GuestCloseRegisterPrompt'),
  { ssr: false },
);
import { isClarityExcludedPath } from '@/lib/clarity';
import { normalizeStoredConsent } from '@/lib/analytics/consent';
import { activateAdClickCookies, captureAttributionFromLocation, clearStoredAttribution } from '@/lib/attributionStore';
import { isMarketingMeasurementHost } from '@/lib/marketingHost';
import { readOrCreateVisitorId } from '@/lib/visitorPresence';
import { SITE_FOOTER_TAGLINE } from '@/lib/siteSeo';
import DeferredSiteAssistant from '@/components/chat/DeferredSiteAssistant';
import { clearAssistantDismissed } from '@/components/chat/SiteAssistantWidget';
import RouteLoadingMascot from '@/components/RouteLoadingMascot';
const Toaster = dynamic(
  () => import('react-hot-toast').then((mod) => ({ default: mod.Toaster })),
  { ssr: false },
);
const WelcomeFormGate = dynamic(() => import('@/components/formularios/WelcomeFormGate'), {
  ssr: false,
});
const OrientationQuizGate = dynamic(() => import('@/components/landing/ab/OrientationQuizGate'), {
  ssr: false,
});
import AuthenticatedAppShell from '@/components/layout/AuthenticatedAppShell';
import { landingFont } from '@/components/home/landing/landingFont';
import SiteNightModeInit from '@/components/layout/SiteNightModeInit';
import SiteTheme from '@/components/layout/SiteTheme';
import { useLevelsStarsBackfill } from '@/hooks/useLevelsStarsBackfill';
import { useClientMounted } from '@/hooks/useClientMounted';

const TOAST_OPTIONS = {
  duration: 4500,
  style: {
    borderRadius: '14px',
    background: '#0f172a',
    color: '#f8fafc',
    padding: '14px 18px',
    fontSize: '14px',
    lineHeight: 1.5,
    boxShadow: '0 16px 40px rgba(15, 23, 42, 0.22)',
    border: '1px solid rgba(148, 163, 184, 0.18)',
  },
  success: {
    iconTheme: { primary: '#34d399', secondary: '#0f172a' },
  },
  error: {
    duration: 6000,
    iconTheme: { primary: '#f87171', secondary: '#0f172a' },
  },
  loading: {
    iconTheme: { primary: '#a48fff', secondary: '#0f172a' },
  },
};

function SiteHeaderBrand({ nav = null, logoOnly = false, logoHref = '/' }) {
  return (
    <header className={`site-header ${landingFont.variable}${logoOnly ? ' site-header--logo-only' : ''}`}>
      <div className="site-header__bar">
        <Link href={logoHref} className="site-header__logo">
          <span>Dralo Academy</span>
        </Link>
        {nav ? <div className="site-header__nav">{nav}</div> : null}
        <div className="site-header__install" data-home-install-slot />
      </div>
    </header>
  );
}

function ClientToaster() {
  const mounted = useClientMounted();
  if (!mounted) return null;
  return (
    <Toaster
      position="top-center"
      reverseOrder={false}
      containerStyle={{ top: 'calc(var(--site-header-height) + 12px)' }}
      toastOptions={{
        ...TOAST_OPTIONS,
        style: { ...TOAST_OPTIONS.style, maxWidth: 'min(28rem, calc(100vw - 2rem))' },
      }}
    />
  );
}

function RootLayoutClientFallback() {
  return (
    <>
      <SiteNightModeInit />
      <SiteHeaderBrand />
      <main className="page-content">
        <RouteLoadingMascot label="Cargando" variant={3} />
      </main>
    </>
  );
}

function RootLayoutClientInner({ children }) {
  const router = useRouter();
  const pathname = usePathname() ?? '';
  const isPublic = isPublicPath(pathname);
  const isMinimalLanding = isMinimalLandingPath(pathname);
  const isAbLanding = isAbExperimentPath(pathname);
  const isAuthFlow = AUTH_FLOW_PATH_PREFIXES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
  /** Superficie interna de Writing v3: solo existe fuera de producción (Fase 8). */
  const allowWithoutAuth =
    isPublic || isWritingV3PreviewPath(pathname) || isStudentProfilePreviewPath(pathname);

  /** Siempre true en SSR y primer render cliente; se resuelve en useEffect. */
  const [authPending, setAuthPending] = useState(true);
  const [session, setSession] = useState(null);
  /** getSession ya respondió. Hasta entonces, si hay cookie, el menú no se enseña. */
  const [sessionChecked, setSessionChecked] = useState(false);
  /** getSession ya confirmó que no hay sesión. Evita quedarse cargando con un token viejo. */
  const [loggedOut, setLoggedOut] = useState(false);
  const [userRole, setUserRole] = useState('student');
  /** Id del usuario cuyo rol se ha leído realmente; null mientras esté pendiente o falle. */
  const [roleConfirmedForUserId, setRoleConfirmedForUserId] = useState(null);
  /**
   * Id del usuario cuyo rol ya se puede pintar en la barra.
   * Hasta entonces la cabecera no muestra enlaces: Tests y el resto salen juntos.
   */
  const [roleSettledForUserId, setRoleSettledForUserId] = useState(null);
  const [cookieConsent, setCookieConsent] = useState(null);
  /** Evita renderizar el banner en SSR (LinkedIn y otros crawlers leían los botones como título). */
  const [cookieConsentHydrated, setCookieConsentHydrated] = useState(false);
  const [cookieBannerVisible, setCookieBannerVisible] = useState(false);
  const [showCookieSettings, setShowCookieSettings] = useState(false);
  /** Bloque Legal/Privacidad del footer: plegado por defecto en móvil. */
  const [footerLegalOpen, setFooterLegalOpen] = useState(false);
  const [cookiePreferences, setCookiePreferences] = useState({
    necessary: true,
    analytics: false,
    personalization: false,
    marketing: false,
  });
  const roleFetchedForUserIdRef = useRef(null);
  const roleSettledForUserIdRef = useRef(null);
  const lastAccessTokenRef = useRef(null);
  /** Usuario vigente: descarta respuestas de rol que llegan tras un cambio de usuario. */
  const currentUserIdRef = useRef(null);

  // El KPI de tiempo mide estudio productivo, no mera navegación autenticada.
  // Home, login, perfil, precios, estrategias, teoría y hubs no suman minutos.
  const heartbeatEnabled = Boolean(session) && isProductiveStudyPath(pathname);
  const clarityProjectId = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID || 'x4qtfjtnkz';
  const metaPixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID || '1072019078553453';
  const analyticsCookiesEnabled = Boolean(cookieConsent) && Boolean(cookiePreferences.analytics);
  const marketingCookiesEnabled = Boolean(cookieConsent) && Boolean(cookiePreferences.marketing);
  const iosNativeApp = isIosNativeAppClient();
  const clarityAnalyticsEnabled =
    !iosNativeApp &&
    analyticsCookiesEnabled &&
    Boolean(clarityProjectId) &&
    !isClarityExcludedPath(pathname);
  const marketingHostOk =
    typeof window !== 'undefined' && isMarketingMeasurementHost(window.location.hostname);
  const metaPixelEnabled =
    !iosNativeApp &&
    marketingCookiesEnabled &&
    Boolean(metaPixelId) &&
    marketingHostOk &&
    !isClarityExcludedPath(pathname);

  useActivityHeartbeat(session, heartbeatEnabled);
  usePageViewTracker(session, true);
  useClarityPageTags(clarityAnalyticsEnabled);
  useLevelsStarsBackfill(session);

  useEffect(() => {
    if (
      allowWithoutAuth ||
      authPending ||
      session ||
      (!loggedOut && hasStoredSupabaseSession())
    ) {
      return undefined;
    }
    const search = typeof window !== 'undefined' ? window.location.search : '';
    try {
      sessionStorage.setItem('dralo_login_next', `${pathname}${search}`);
    } catch {
      /* el login abre igual, sin el destino en la URL */
    }
    router.replace('/login/');
    return undefined;
  }, [allowWithoutAuth, authPending, session, loggedOut, pathname, router]);

  useEffect(() => {
    if (allowWithoutAuth) {
      setAuthPending(false);
    }
  }, [allowWithoutAuth]);

  useEffect(() => {
    let cancelled = false;

    const hydrateAuth = async (newSession) => {
      if (cancelled) return;

      const accessToken = newSession?.access_token ?? null;
      const uid = newSession?.user?.id ?? null;
      const sameSession =
        accessToken &&
        accessToken === lastAccessTokenRef.current &&
        uid &&
        roleFetchedForUserIdRef.current === uid;

      lastAccessTokenRef.current = accessToken;
      const previousUid = currentUserIdRef.current;
      currentUserIdRef.current = uid;
      if (previousUid !== uid) {
        setRoleConfirmedForUserId(null);
        roleSettledForUserIdRef.current = null;
        setRoleSettledForUserId(null);
      }
      setSession(newSession);
      setSessionChecked(true);

      if (!uid) {
        roleFetchedForUserIdRef.current = null;
        setUserRole('student');
        roleSettledForUserIdRef.current = null;
        setRoleSettledForUserId(null);
        setLoggedOut(true);
        if (!allowWithoutAuth) setAuthPending(false);
        return;
      }

      setLoggedOut(false);

      const cachedRole = peekCachedRoleName(uid);
      if (cachedRole) {
        setUserRole(normalizeRoleName(cachedRole));
        roleSettledForUserIdRef.current = uid;
        setRoleSettledForUserId(uid);
      }

      if (!allowWithoutAuth && (cachedRole || sameSession)) setAuthPending(false);

      if (sameSession) {
        roleSettledForUserIdRef.current = uid;
        setRoleSettledForUserId(uid);
        return;
      }

      void resolveRoleByUserId(uid, newSession.user.email)
        .then(({ role, confirmed }) => {
          if (cancelled) return;
          const next = nextRoleConfirmation({
            currentUserId: currentUserIdRef.current,
            resolvedForUserId: uid,
            confirmed,
          });
          if (!next.apply) return;
          roleFetchedForUserIdRef.current = uid;
          setUserRole(normalizeRoleName(role));
          setRoleConfirmedForUserId(next.confirmedForUserId);
          roleSettledForUserIdRef.current = uid;
          setRoleSettledForUserId(uid);
          if (!allowWithoutAuth) setAuthPending(false);
        })
        .catch(() => {
          if (cancelled || currentUserIdRef.current !== uid) return;
          roleSettledForUserIdRef.current = uid;
          setRoleSettledForUserId(uid);
          if (!allowWithoutAuth) setAuthPending(false);
        });
    };

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!cancelled) void hydrateAuth(session);
    }).catch(() => {
      if (!cancelled) setSessionChecked(true);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, newSession) => {
      // Este callback corre con el candado de auth cogido. Cualquier consulta
      // a Supabase aquí dentro deja el login esperando hasta que el candado vence.
      setTimeout(() => {
        if (cancelled) return;
        if (event === 'SIGNED_IN' && newSession) {
          clearAssistantDismissed();
          lastAccessTokenRef.current = newSession.access_token ?? null;
          roleFetchedForUserIdRef.current = null;
          const uid = newSession.user?.id ?? null;
          currentUserIdRef.current = uid;
          setRoleConfirmedForUserId(null);
          setLoggedOut(false);
          setSession(newSession);
          setSessionChecked(true);
          if (uid) {
            const cachedRole = peekCachedRoleName(uid);
            if (cachedRole) {
              setUserRole(normalizeRoleName(cachedRole));
              roleSettledForUserIdRef.current = uid;
              setRoleSettledForUserId(uid);
              setAuthPending(false);
            } else if (roleSettledForUserIdRef.current !== uid) {
              roleSettledForUserIdRef.current = null;
              setRoleSettledForUserId(null);
            }
            void resolveRoleByUserId(uid, newSession.user.email)
              .then(({ role, confirmed }) => {
                if (cancelled) return;
                const next = nextRoleConfirmation({
                  currentUserId: currentUserIdRef.current,
                  resolvedForUserId: uid,
                  confirmed,
                });
                if (!next.apply) return;
                roleFetchedForUserIdRef.current = uid;
                setUserRole(normalizeRoleName(role));
                setRoleConfirmedForUserId(next.confirmedForUserId);
                roleSettledForUserIdRef.current = uid;
                setRoleSettledForUserId(uid);
                setAuthPending(false);
              })
              .catch(() => {
                if (cancelled || currentUserIdRef.current !== uid) return;
                roleSettledForUserIdRef.current = uid;
                setRoleSettledForUserId(uid);
                setAuthPending(false);
              });
          } else {
            setAuthPending(false);
          }
          return;
        }
        if (event === 'SIGNED_OUT') {
          lastAccessTokenRef.current = null;
          roleFetchedForUserIdRef.current = null;
          currentUserIdRef.current = null;
          setRoleConfirmedForUserId(null);
          roleSettledForUserIdRef.current = null;
          setRoleSettledForUserId(null);
          setLoggedOut(true);
          setSession(null);
          setSessionChecked(true);
          setUserRole('student');
          if (!allowWithoutAuth) setAuthPending(false);
          return;
        }
        if (event === 'TOKEN_REFRESHED') {
          lastAccessTokenRef.current = newSession?.access_token ?? null;
          setSession(newSession);
          return;
        }
        void hydrateAuth(newSession);
      }, 0);
    });
    return () => {
      cancelled = true;
      sub?.subscription?.unsubscribe?.();
    };
  }, [allowWithoutAuth]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const hint = root.classList.contains(SESSION_HINT_CLASS);
    if (!hint) {
      root.classList.add('nav-auth-ready');
      return;
    }
    if (!sessionChecked) {
      root.classList.remove('nav-auth-ready');
      return;
    }
    const uid = session?.user?.id ?? null;
    const ready = !uid || roleSettledForUserId === uid;
    root.classList.toggle('nav-auth-ready', ready);
  }, [sessionChecked, session, roleSettledForUserId]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('dralo_cookie_consent');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.preferences || parsed?.mode) {
          setCookiePreferences(normalizeStoredConsent(parsed));
        }
        setCookieConsent(parsed);
      }
    } catch (_error) {
      setCookieConsent(null);
    } finally {
      setCookieConsentHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!cookieConsentHydrated || cookieConsent || isDraloAppSurface()) {
      setCookieBannerVisible(false);
      return undefined;
    }
    setCookieBannerVisible(true);
    return undefined;
  }, [cookieConsentHydrated, cookieConsent]);

  useEffect(() => {
    const openCookieSettingsFromEvent = () => setShowCookieSettings(true);
    window.addEventListener('dralo:open-cookie-settings', openCookieSettingsFromEvent);
    return () => window.removeEventListener('dralo:open-cookie-settings', openCookieSettingsFromEvent);
  }, []);

  /**
   * Un SW registrado en localhost sirve bundles cacheados y rompe el HMR, lo que
   * acaba en errores de DOM de React. Se limpia en cualquier página, no solo en el buzón.
   */
  useEffect(() => {
    if (process.env.NODE_ENV === 'production') return;
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

    void navigator.serviceWorker.getRegistrations().then(async (registrations) => {
      if (!registrations.length) return;
      await Promise.all(registrations.map((registration) => registration.unregister()));
      if ('caches' in window) {
        const names = await window.caches.keys();
        await Promise.all(names.map((name) => window.caches.delete(name)));
      }
      try {
        if (window.sessionStorage.getItem('dralo_dev_sw_cleared') === '1') return;
        window.sessionStorage.setItem('dralo_dev_sw_cleared', '1');
      } catch {
        /* ignore */
      }
      window.location.reload();
    });
  }, []);

  /**
   * Producción: purga SW antiguos que interceptaban HTML (offline loop) y registra
   * el worker solo para push, sin tocar la navegación.
   */
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

    void (async () => {
      try {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map((registration) => registration.unregister()));
        if ('caches' in window) {
          const names = await window.caches.keys();
          await Promise.all(names.map((name) => window.caches.delete(name)));
        }
        const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
        registration.waiting?.postMessage({ type: 'SKIP_WAITING' });
        await registration.update().catch(() => {});
      } catch {
        /* ignore */
      }
    })();
  }, []);

  if (isAuthFlow) {
    return (
      <>
        <SiteNightModeInit />
        <ClientToaster />
        <main className="page-content">{children}</main>
      </>
    );
  }

  if (!allowWithoutAuth && authPending) {
    return (
      <>
        <SiteNightModeInit />
        <ClientToaster />
        <SiteHeaderBrand />
        <main className="page-content">
          <RouteLoadingMascot label="Cargando" variant={3} />
        </main>
      </>
    );
  }

  if (!allowWithoutAuth && !session && !loggedOut && hasStoredSupabaseSession()) {
    return (
      <>
        <SiteNightModeInit />
        <ClientToaster />
        <SiteHeaderBrand />
        <main className="page-content">
          <RouteLoadingMascot label="Cargando" variant={3} />
        </main>
      </>
    );
  }

  if (!allowWithoutAuth && !session) {
    return (
      <>
        <SiteNightModeInit />
        <ClientToaster />
        <SiteHeaderBrand />
        <main className="page-content">
          <RouteLoadingMascot label="Redirigiendo al login" variant={3} />
        </main>
      </>
    );
  }

  const handleLogout = () => {
    lastAccessTokenRef.current = null;
    roleFetchedForUserIdRef.current = null;
    currentUserIdRef.current = null;
    setRoleConfirmedForUserId(null);
    setSession(null);
    setUserRole('student');
    void performLogout();
  };

  const saveCookieConsent = (preferences, mode) => {
    const payload = {
      mode,
      updatedAt: new Date().toISOString(),
      preferences: {
        necessary: true,
        analytics: Boolean(preferences.analytics),
        personalization: Boolean(preferences.personalization),
        marketing: Boolean(preferences.marketing),
      },
    };

    localStorage.setItem('dralo_cookie_consent', JSON.stringify(payload));
    setCookiePreferences(payload.preferences);
    setCookieConsent(payload);
    setShowCookieSettings(false);
    if (payload.preferences.marketing) {
      captureAttributionFromLocation();
      activateAdClickCookies();
    } else {
      clearStoredAttribution();
    }
    const visitorId = readOrCreateVisitorId();
    if (visitorId) {
      void fetch('/api/analytics/consent/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          visitorId,
          mode,
          analytics: payload.preferences.analytics,
          marketing: payload.preferences.marketing,
        }),
        keepalive: true,
      }).catch(() => {});
    }
  };

  const acceptAllCookies = () => {
    saveCookieConsent(
      {
        analytics: true,
        personalization: true,
        marketing: true,
      },
      'all'
    );
  };

  const acceptNecessaryCookies = () => {
    saveCookieConsent(
      {
        analytics: false,
        personalization: false,
        marketing: false,
      },
      'necessary_only'
    );
  };

  return (
    <>
      <SiteNightModeInit />
      <SiteTheme />
      <ClientToaster />
      <ClientAnalyticsLoader
        clarityEnabled={clarityAnalyticsEnabled}
        clarityProjectId={clarityProjectId}
        pixelEnabled={metaPixelEnabled}
        pixelId={metaPixelId}
        analyticsEnabled={analyticsCookiesEnabled && !iosNativeApp && marketingHostOk}
        marketingEnabled={marketingCookiesEnabled && !iosNativeApp && marketingHostOk}
      />

      {isMinimalLanding ? (
        <>
          <SiteHeaderBrand
            logoOnly
            logoHref={isAbLanding ? '/' : '/ejercicios-b2-first/reading-and-use-of-english/'}
          />
          <main className="page-content page-content--conversion-landing">{children}</main>
        </>
      ) : (
        <AuthenticatedAppShell
          session={session}
          userRole={userRole}
          roleConfirmedForUserId={roleConfirmedForUserId}
          roleSettledForUserId={roleSettledForUserId}
          onLogout={handleLogout}
        >
          {children}
        </AuthenticatedAppShell>
      )}

      <VisitorPresence />
      <GuestCloseRegisterPrompt />
      <DeferredSiteAssistant enabled={Boolean(session) && !isMinimalLanding} />

      {session && !isMinimalLanding ? (
        <>
          <WelcomeFormGate
            session={session}
            userRole={userRole}
            roleConfirmedForUserId={roleConfirmedForUserId}
          />
          <OrientationQuizGate
            session={session}
            userRole={userRole}
            roleConfirmedForUserId={roleConfirmedForUserId}
          />
        </>
      ) : null}

      {cookieBannerVisible && !cookieConsent && (
        <div
          className="cookie-banner"
          role="dialog"
          aria-label="Configuracion de cookies"
          data-nosnippet
        >
          <div className="cookie-banner-content">
            <p>
              Usamos cookies necesarias para que la web funcione. Las de analítica
              (Google Analytics 4 y Microsoft Clarity) y las de marketing
              (Google Ads y Meta) solo se activan si las aceptas. Más información
              en la <Link href="/politica-cookies">Política de cookies</Link> y la{' '}
              <Link href="/politica-privacidad">Política de privacidad</Link>.
            </p>
            <div className="cookie-banner-actions">
              <button onClick={acceptAllCookies} className="cookie-btn cookie-btn-primary" type="button">
                Aceptar todas las cookies
              </button>
              <button onClick={acceptNecessaryCookies} className="cookie-btn cookie-btn-secondary" type="button">
                Solo cookies necesarias
              </button>
              <button onClick={() => setShowCookieSettings((prev) => !prev)} className="cookie-btn cookie-btn-link" type="button">
                Ajustar la configuracion de cookies
              </button>
            </div>
          </div>
        </div>
      )}

      {showCookieSettings && (
        <div className="cookie-settings-panel" role="dialog" aria-label="Ajustes de cookies">
          <h4>Configuracion de cookies</h4>
          <label>
            <input type="checkbox" checked disabled />
            Cookies necesarias (siempre activas)
          </label>
          <label>
            <input
              type="checkbox"
              checked={cookiePreferences.analytics}
              onChange={(e) =>
                setCookiePreferences((prev) => ({
                  ...prev,
                  analytics: e.target.checked,
                }))
              }
            />
            Cookies analiticas
          </label>
          <label>
            <input
              type="checkbox"
              checked={cookiePreferences.personalization}
              onChange={(e) =>
                setCookiePreferences((prev) => ({
                  ...prev,
                  personalization: e.target.checked,
                }))
              }
            />
            Cookies de personalizacion
          </label>
          <label>
            <input
              type="checkbox"
              checked={cookiePreferences.marketing}
              onChange={(e) =>
                setCookiePreferences((prev) => ({
                  ...prev,
                  marketing: e.target.checked,
                }))
              }
            />
            Cookies de marketing (Google Ads y Meta)
          </label>
          <div className="cookie-settings-actions">
            <button
              type="button"
              className="cookie-btn cookie-btn-primary"
              onClick={() =>
                saveCookieConsent(
                  {
                    analytics: cookiePreferences.analytics,
                    personalization: cookiePreferences.personalization,
                    marketing: cookiePreferences.marketing,
                  },
                  'custom'
                )
              }
            >
              Guardar configuracion
            </button>
            <button
              type="button"
              className="cookie-btn cookie-btn-secondary"
              onClick={() => setShowCookieSettings(false)}
            >
              Cerrar
            </button>
          </div>
        </div>
      )}

      <footer className="footer legal-footer">
        <div className="legal-footer-content">
          <div className="legal-footer-legal">
            <button
              type="button"
              className="legal-footer-toggle"
              aria-expanded={footerLegalOpen}
              aria-controls="legal-footer-links"
              onClick={() => setFooterLegalOpen((open) => !open)}
            >
              <span>Legal y privacidad</span>
              <span className="legal-footer-toggle__chevron" aria-hidden>
                {footerLegalOpen ? '▴' : '▾'}
              </span>
            </button>
            <div
              id="legal-footer-links"
              className={`legal-footer-links${footerLegalOpen ? ' is-open' : ''}`}
            >
              <div className="legal-footer-column">
                <p className="legal-footer-column__title">Legal</p>
                <ul className="legal-footer-list">
                  <li>
                    <Link href="/terminos-condiciones">Términos y condiciones</Link>
                  </li>
                  <li>
                    <Link href="/aviso-legal">Aviso legal</Link>
                  </li>
                  <li>
                    <Link href="/politica-reembolsos">Política de reembolsos</Link>
                  </li>
                  <li>
                    <Link href="/normas-comunidad">Normas de comunidad</Link>
                  </li>
                  <li>
                    <Link href="/contacto/">Contacta con nosotros</Link>
                  </li>
                </ul>
              </div>
              <div className="legal-footer-column">
                <p className="legal-footer-column__title">Privacidad</p>
                <ul className="legal-footer-list">
                  <li>
                    <Link href="/politica-privacidad">Política de privacidad</Link>
                  </li>
                  <li>
                    <Link href="/politica-cookies">Política de cookies</Link>
                  </li>
                  <li>
                    <Link href="/proteccion-datos">Protección de datos</Link>
                  </li>
                  <li>
                    <button
                      type="button"
                      className="legal-footer-link-btn"
                      onClick={() => setShowCookieSettings(true)}
                    >
                      Ajustes de cookies
                    </button>
                  </li>
                </ul>
              </div>
              <div className="legal-footer-column legal-footer-column--reviews">
                <FooterReviews />
                <ul className="legal-footer-list footer-review__links">
                  <li>
                    <Link href="/precios">Pricing</Link>
                  </li>
                  <li>
                    <Link href="/blog">Blog</Link>
                  </li>
                  <li>
                    <Link href="/newsletter/">Newsletter</Link>
                  </li>
                </ul>
              </div>
              <div className="legal-footer-column legal-footer-column--tagline">
                <DraloTagline className="dralo-tagline--footer" />
                <p className="legal-footer-copy legal-footer-copy--tagline legal-footer-copy--tagline-desc">
                  {SITE_FOOTER_TAGLINE}
                </p>
                <p className="legal-footer-copy legal-footer-copy--tagline legal-footer-meta">
                  <span>© {new Date().getFullYear()} Dralo</span>
                  <span className="legal-footer-meta__sep" aria-hidden="true">
                    ·
                  </span>
                  <span className="legal-footer-version">Versión 1.0.95</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}

export default function RootLayoutClient({ children }) {
  return (
    <Suspense fallback={<RootLayoutClientFallback />}>
      <RootLayoutClientInner>{children}</RootLayoutClientInner>
    </Suspense>
  );
}
