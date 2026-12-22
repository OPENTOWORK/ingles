'use client';
import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/utils/supabaseClient';
import { getRedirectPathByUserId, getRedirectPathByRoleName, peekCachedRoleName } from '@/utils/authRoles';
import {
  destinationAfterLogin,
  isPhoneViewport,
  isSiteReviewNext,
  markOpenMainMenuAfterLogin,
} from '@/utils/postAuthNavigation';
import { completeSignIn } from '@/utils/completeSignIn';
import { reportLoginAttempt } from '@/utils/reportLoginAttempt';
import { ensureAppUserProfile } from '@/utils/ensureAppUserProfile';
import { clearLogoutPending, markJustLoggedIn } from '@/utils/logout';
import toast from 'react-hot-toast';
import SiteMascot from '@/components/SiteMascot';
import PasswordInput from '@/components/PasswordInput';
import GoogleIdentityButton from '@/components/auth/GoogleIdentityButton';
import AppleSignInButton from '@/components/auth/AppleSignInButton';
import { isAppleSignInCancelled, signInWithNativeApple } from '@/lib/nativeAppleAuth';
import { landingFont } from '@/components/home/landing/landingFont';
import { claimRememberedCheckout } from '@/lib/stripe/guestCheckout';
import { trackSignUp } from '@/lib/signupTracking';
import { trackCompleteRegistration } from '@/lib/meta/browser';
import { reportSignupComplete } from '@/lib/signupCompleteClient';
import {
  clearRememberedLoginNext,
  readRememberedLoginNext,
  rememberLoginNext,
  sanitizeLoginNext,
} from '@/lib/loginNext';
import {
  DRALO_APP_DROP_PARAM,
  appSessionShouldPersist,
  isDraloAppSurface,
  markAppRemember,
  withAppPreviewSearch,
} from '@/lib/draloAppShell';

const LOGIN_GREETINGS = [
  '¡Tu B2 empieza aquí! 🚀',
  '¡Vamos a por ese aprobado! 🎯',
  '¡Qué alegría verte por aquí! 💜',
  '¡Entra, que tenemos mucho que practicar!',
  '¡Cada ejercicio te acerca a tu B2!',
  '¡Hoy puede ser un gran día para mejorar tu inglés!',
  '¡Ey! ¿Preparado para superar tu próximo examen?',
  '¡Yo te ayudo a dominar el B2! 💪',
  '¡Un poquito de práctica hoy, un gran resultado mañana!',
  '¡Tu próximo aprobado empieza con un clic!',
  '¡Hey! 👋 ¿Listo para conseguir tu B2?',
];

function isAuthOrLandingNextPath(path = '') {
  const p = String(path || '').split('?')[0];
  return (
    p === '/login' ||
    p.startsWith('/login/') ||
    p === '/registro' ||
    p.startsWith('/registro/') ||
    p.startsWith('/auth/') ||
    p.startsWith('/reset-password') ||
    p.startsWith('/update-password') ||
    p.startsWith('/campana') ||
    p.startsWith('/preparar-b2')
  );
}

function getSafeNextPath(searchParams) {
  const fromQuery = sanitizeLoginNext(searchParams?.get('next') || '');
  if (fromQuery && !isAuthOrLandingNextPath(fromQuery)) return fromQuery;
  const stored = readRememberedLoginNext();
  if (stored && !isAuthOrLandingNextPath(stored)) return stored;
  return null;
}

function withTimeout(promise, ms, fallback) {
  return new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      resolve(fallback);
    }, ms);
    Promise.resolve(promise)
      .then((value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(value);
      })
      .catch(() => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(fallback);
      });
  });
}

async function resolvePostLoginPath(user, searchParams) {
  const nextPath = getSafeNextPath(searchParams);
  const phone = isPhoneViewport();
  const app = isDraloAppSurface();
  const reviewNext = isSiteReviewNext(nextPath);

  let rolePath;
  if (!nextPath || reviewNext) {
    const cachedRole = peekCachedRoleName(user.id);
    rolePath = cachedRole
      ? getRedirectPathByRoleName(cachedRole)
      : await withTimeout(
          getRedirectPathByUserId(user.id, user.email),
          2500,
          getRedirectPathByRoleName('student'),
        );
  }

  const path = destinationAfterLogin({
    nextPath: nextPath || undefined,
    rolePath,
    phone,
    app,
  });

  if (reviewNext && !isSiteReviewNext(path)) clearRememberedLoginNext();
  if (path === '/' && phone) markOpenMainMenuAfterLogin();
  return app ? withAppPreviewSearch(path) : path;
}

/** Tras el login: no bloquear por Stripe; navegar de verdad (no soft-nav). */
async function leaveLoginAfterSuccess({ user, searchParams, onAppEntry }) {
  markJustLoggedIn();
  void ensureAppUserProfile().catch(() => {});
  const createdMs = Date.parse(user?.created_at || '');
  if (Number.isFinite(createdMs) && Date.now() - createdMs < 3 * 60 * 1000) {
    const session = (await supabase.auth.getSession()).data?.session;
    const complete = await reportSignupComplete({
      userId: user?.id,
      email: user?.email,
      accessToken: session?.access_token,
    });
    const method = user?.app_metadata?.provider || 'google';
    trackSignUp({ method, userId: user?.id, email: user?.email });
    trackCompleteRegistration({
      userId: user?.id,
      email: user?.email,
      serverSent: Boolean(complete?.metaSent),
    });
  }
  void claimRememberedCheckout()
    .then((claimed) => {
      if (claimed) toast.success('El año de Plus ya está activo en tu cuenta.');
    })
    .catch((claimError) => {
      toast.error(claimError?.message || 'El pago está hecho, pero no se pudo activar el plan.');
    });

  let path = '/ejercicios-b2-first/reading-and-use-of-english/';
  try {
    path = await withTimeout(
      resolvePostLoginPath(user, searchParams),
      3000,
      path,
    );
  } catch (error) {
    console.error('resolvePostLoginPath failed:', error);
  }

  if (isDraloAppSurface()) {
    onAppEntry?.(path);
    return;
  }

  window.location.assign(path);
}

/** Mensajes de /auth/confirm cuando un enlace de correo no se puede canjear. */
let lastLoginErrorToastKey = '';
let lastLoginErrorToastAt = 0;

const LINK_ERRORS = {
  link_expired: 'El enlace del correo ha caducado. Inicia sesión con tu contraseña o pide uno nuevo.',
  link_used: 'Ese enlace ya se había usado. Inicia sesión con tu email y contraseña.',
  link_invalid: 'El enlace del correo no es válido. Inicia sesión con tu email y contraseña.',
  oauth_state:
    'La conexión con Google caducó antes de volver. Pulsa Continuar con Google otra vez y acepta el acceso enseguida.',
};

function LoginPageInner() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState(null);
  /** Email cuya cuenta existe pero sigue sin confirmar. */
  const [unconfirmedEmail, setUnconfirmedEmail] = useState('');
  const [resendState, setResendState] = useState('idle');
  const [googleUnavailable, setGoogleUnavailable] = useState(false);
  const [googleRetry, setGoogleRetry] = useState(0);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [appleLoading, setAppleLoading] = useState(false);
  const [greeting, setGreeting] = useState('');
  const [entryChoice, setEntryChoice] = useState(null);

  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const index = Math.floor(Math.random() * LOGIN_GREETINGS.length);
    setGreeting(LOGIN_GREETINGS[index]);
  }, []);

  useEffect(() => {
    const raw = searchParams?.get('next');
    if (!raw) return;
    rememberLoginNext(raw);
    const params = new URLSearchParams(searchParams.toString());
    params.delete('next');
    const query = params.toString();
    router.replace(query ? `/login/?${query}` : '/login/');
  }, [searchParams, router]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (entryChoice) return;
      clearLogoutPending();
      const inApp = isDraloAppSurface();
      const dropSavedSession = searchParams.get(DRALO_APP_DROP_PARAM) === '1'
        || (inApp && !appSessionShouldPersist());
      if (dropSavedSession) {
        await supabase.auth.signOut();
        if (!cancelled && searchParams.get(DRALO_APP_DROP_PARAM) === '1') {
          router.replace(withAppPreviewSearch('/login/'));
        }
        return;
      }
      const { data: { session } } = await supabase.auth.getSession();
      if (cancelled || !session?.user) return;
      const path = await withTimeout(
        resolvePostLoginPath(session.user, searchParams),
        3000,
        '/ejercicios-b2-first/reading-and-use-of-english/',
      );
      if (!cancelled) window.location.assign(path);
    })();
    return () => {
      cancelled = true;
    };
  }, [router, searchParams, entryChoice]);

  const registerHref = (() => {
    const query = searchParams.toString();
    return query ? `/registro/?${query}` : '/registro';
  })();

  useEffect(() => {
    const errorCode = searchParams.get('error_code');
    const linkError = searchParams.get('error');
    const key =
      errorCode === 'bad_oauth_state' || linkError === 'oauth_state'
        ? 'oauth_state'
        : linkError && linkError !== 'null'
          ? linkError
          : '';
    if (!key) return;

    const now = Date.now();
    if (lastLoginErrorToastKey === key && now - lastLoginErrorToastAt < 1500) return;
    lastLoginErrorToastKey = key;
    lastLoginErrorToastAt = now;

    toast.error(key === 'oauth_state' ? LINK_ERRORS.oauth_state : LINK_ERRORS[key] || LINK_ERRORS.link_invalid);
  }, [searchParams]);

  useEffect(() => {
    if (lockoutUntil && Date.now() >= lockoutUntil) {
      setFailedAttempts(0);
      setLockoutUntil(null);
    }
  }, [lockoutUntil]);

  const handleLogin = async (e) => {
    e.preventDefault();

    if (lockoutUntil && Date.now() < lockoutUntil) {
      toast.error("Demasiados intentos fallidos. Intenta de nuevo en unos segundos.");
      return;
    }

    if (!email || !password) {
      toast.error("Email y contraseña son obligatorios");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast.error("Por favor, introduce un email válido.");
      return;
    }

    setLoading(true);
    setUnconfirmedEmail('');
    setResendState('idle');
    const loadingToast = toast.loading("Iniciando sesión...");
    clearLogoutPending();

    const { data: signInData, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      toast.dismiss(loadingToast);
      setLoading(false);
      const message = error.message.toLowerCase();

      // La contraseña es correcta pero falta verificar el buzón: no es un
      // intento fallido, así que no cuenta para el bloqueo temporal.
      if (error.code === 'email_not_confirmed' || message.includes('email not confirmed')) {
        setUnconfirmedEmail(email.trim().toLowerCase());
        reportLoginAttempt({ email, code: 'email_not_confirmed' });
        toast.error('Tu email todavía no está confirmado.');
        return;
      }

      setFailedAttempts((prev) => {
        const next = prev + 1;
        if (next >= 5) {
          setLockoutUntil(Date.now() + 30 * 1000);
          toast.error("Has superado el número de intentos. Espera 30 segundos.");
        }
        return next;
      });

      if (message.includes("invalid login credentials")) {
        reportLoginAttempt({ email, code: 'invalid_credentials' });
        toast.error("Email o contraseña incorrectos. Revisa que el email esté bien escrito.");
      } else if (message.includes("user not found")) {
        reportLoginAttempt({ email, code: 'user_not_found' });
        toast.error("Usuario no encontrado.");
      } else if (message.includes('rate limit') || error.code === 'over_request_rate_limit') {
        reportLoginAttempt({ email, code: 'rate_limit' });
        toast.error("Ha ocurrido un error inesperado. Intenta más tarde.");
      } else {
        console.error("Error desconocido de Supabase:", error);
        reportLoginAttempt({ email, code: 'unexpected' });
        toast.error("Ha ocurrido un error inesperado. Intenta más tarde.");
      }
      return;
    }

    const result = await completeSignIn(signInData);

    toast.dismiss(loadingToast);
    setLoading(false);

    if (!result.ok) {
      console.error('completeSignIn failed:', result.reason, result.error);
      reportLoginAttempt({ email, code: 'session_not_saved' });
      toast.error('No se pudo guardar la sesión. Inténtalo de nuevo.');
      return;
    }

    toast.success("Inicio de sesión exitoso");
    setFailedAttempts(0);
    await leaveLoginAfterSuccess({
      user: result.user,
      searchParams,
      onAppEntry: (path) => setEntryChoice({ path }),
    });
  };

  const handleResendConfirmation = async () => {
    setResendState('sending');
    try {
      const res = await fetch('/api/auth/resend-confirmation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: unconfirmedEmail }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setResendState('idle');
        if (res.status === 429 || data.code === 'RATE_LIMIT') {
          toast.error(
            data.error ||
              'Has pedido demasiados correos seguidos. Espera unos minutos y revisa spam.',
          );
        } else {
          toast.error(data.error || 'No se pudo reenviar el correo. Inténtalo en unos minutos.');
        }
        return;
      }

      if (data.alreadyConfirmed) {
        setUnconfirmedEmail('');
        setResendState('idle');
        toast.success(data.message);
        return;
      }

      setResendState('sent');
      toast.success(data.message || 'Correo de confirmación reenviado.');
    } catch {
      setResendState('idle');
      toast.error('No se pudo reenviar el correo. Comprueba tu conexión.');
    }
  };

  const handleGoogleIdToken = async ({ credential, nonce }) => {
    if (!credential || googleLoading) return;
    setGoogleLoading(true);
    const loadingToast = toast.loading('Iniciando sesión con Google...');
    clearLogoutPending();

    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token: credential,
      nonce,
    });

    if (error) {
      toast.dismiss(loadingToast);
      setGoogleLoading(false);
      console.error('[login] google id token', error);
      reportLoginAttempt({ code: 'oauth_failed', provider: 'google' });
      toast.error('No se pudo iniciar sesión con Google. Inténtalo de nuevo.');
      return;
    }

    const result = await completeSignIn(data);
    toast.dismiss(loadingToast);
    setGoogleLoading(false);

    if (!result.ok) {
      console.error('completeSignIn failed:', result.reason, result.error);
      reportLoginAttempt({
        email: data?.user?.email || '',
        code: 'session_not_saved',
        provider: 'google',
      });
      toast.error('No se pudo guardar la sesión. Inténtalo de nuevo.');
      return;
    }

    toast.success('Inicio de sesión exitoso');
    await leaveLoginAfterSuccess({
      user: result.user,
      searchParams,
      onAppEntry: (path) => setEntryChoice({ path }),
    });
  };

  const handleAppleSignIn = async () => {
    if (appleLoading || googleLoading) return;
    setAppleLoading(true);
    const loadingToast = toast.loading('Iniciando sesión con Apple...');
    clearLogoutPending();
    try {
      const data = await signInWithNativeApple();
      const result = await completeSignIn(data);
      toast.dismiss(loadingToast);
      if (!result.ok) {
        reportLoginAttempt({ code: 'session_not_saved', provider: 'apple' });
        toast.error('No se pudo guardar la sesión. Inténtalo de nuevo.');
        return;
      }
      void ensureAppUserProfile().catch(() => {});
      toast.success('Inicio de sesión exitoso');
      await leaveLoginAfterSuccess({
        user: result.user,
        searchParams,
        onAppEntry: (path) => setEntryChoice({ path }),
      });
    } catch (error) {
      toast.dismiss(loadingToast);
      if (isAppleSignInCancelled(error)) return;
      reportLoginAttempt({ code: 'oauth_failed', provider: 'apple' });
      const message = String(error?.message || '').toLowerCase();
      if (message.includes('already') || message.includes('registered')) {
        toast.error('Ese correo ya tiene cuenta. Entra con el método que usaste la primera vez.');
        return;
      }
      toast.error('No se pudo iniciar sesión con Apple. Inténtalo de nuevo.');
    } finally {
      setAppleLoading(false);
    }
  };

  const confirmAppEntry = (save) => {
    markAppRemember(save);
    router.replace(withAppPreviewSearch(entryChoice?.path || '/'));
  };

  if (entryChoice) {
    return (
      <main className={`login-page ${landingFont.variable}`} style={styles.main}>
        <div className="login-page__mascot">
          <SiteMascot variant={3} width={132} alt="Dralo te da la bienvenida" />
        </div>
        <h2 className="login-page__title">¿Guardar el acceso?</h2>
        <p style={{ margin: '0 0 1.25rem', textAlign: 'center', lineHeight: 1.5 }}>
          Si lo guardas, la próxima vez la app se abre en la página de inicio, sin volver a pedir la contraseña.
        </p>
        <button type="button" style={styles.button} onClick={() => confirmAppEntry(true)}>
          Guardar y entrar
        </button>
        <button
          type="button"
          onClick={() => confirmAppEntry(false)}
          style={{ ...styles.button, marginTop: '0.75rem', background: '#fff', color: '#6a4be8', border: '1.5px solid #cfc3ff', boxShadow: 'none' }}
        >
          Solo esta vez
        </button>
      </main>
    );
  }

  return (
    <main className={`login-page ${landingFont.variable}`} style={styles.main}>
      <div className="login-page__mascot">
        <SiteMascot variant={3} width={132} alt="Dralo te da la bienvenida" />
        {greeting ? <p className="login-page__bubble">{greeting}</p> : null}
      </div>
      <h2 className="login-page__title">Login / Register</h2>

      {unconfirmedEmail && (
        <div style={styles.noticeBox}>
          <strong style={{ display: 'block', marginBottom: '0.35rem' }}>
            Confirma tu email para entrar
          </strong>
          <p style={{ margin: '0 0 0.75rem' }}>
            Enviamos un enlace de confirmación a <strong>{unconfirmedEmail}</strong>. Ábrelo y
            podrás iniciar sesión. Mira también en spam o promociones.
          </p>
          <p style={{ margin: '0 0 0.75rem', fontSize: '0.85rem' }}>
            Si ya abriste el enlace, pulsa <strong>Login</strong> de nuevo: no hace falta reenviar
            el correo.
          </p>
          <button
            type="button"
            onClick={handleResendConfirmation}
            disabled={resendState !== 'idle'}
            style={{
              ...styles.noticeButton,
              cursor: resendState === 'idle' ? 'pointer' : 'default',
              opacity: resendState === 'idle' ? 1 : 0.7,
            }}
          >
            {resendState === 'sending'
              ? 'Enviando…'
              : resendState === 'sent'
                ? 'Correo reenviado'
                : 'Reenviar correo de confirmación'}
          </button>
        </div>
      )}

      <form onSubmit={handleLogin}>
        <label htmlFor="email" style={styles.label}>Email</label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          style={styles.input}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <label htmlFor="password" style={{ ...styles.label, marginTop: "1rem" }}>Password</label>
        <PasswordInput
          id="password"
          autoComplete="current-password"
          placeholder="••••••••"
          style={styles.input}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <button
          type="submit"
          style={{
            ...styles.button,
            ...(loading ? { background: '#c4b8f5', boxShadow: 'none', cursor: 'not-allowed' } : null),
          }}
          disabled={loading}
        >
          {loading ? "Cargando..." : "Login"}
        </button>

        <p style={styles.linkText}>
          <a href="/reset-password" style={styles.link}>¿Has olvidado tu contraseña?</a>
        </p>
        <p style={styles.linkText}>
          ¿No tienes cuenta? <a href={registerHref} style={styles.link}>Regístrate</a>
        </p>
      </form>

      <p className="login-page__divider" role="separator">
        <span>o</span>
      </p>

      <GoogleIdentityButton
        key={googleRetry}
        disabled={googleLoading || appleLoading}
        onCredential={handleGoogleIdToken}
        onUnavailable={() => setGoogleUnavailable(true)}
      />
      <AppleSignInButton
        disabled={googleLoading}
        busy={appleLoading}
        onPress={handleAppleSignIn}
      />
      {googleUnavailable ? (
        <p className="login-page__google-note">
          No se ha podido cargar Google.{' '}
          <button
            type="button"
            onClick={() => {
              setGoogleUnavailable(false);
              setGoogleRetry((n) => n + 1);
            }}
          >
            Reintentar
          </button>
        </p>
      ) : null}
    </main>
  );
}

const styles = {
  main: {
    maxWidth: "440px",
    margin: "2.75rem auto 3rem",
    padding: "2rem 1.75rem 1.75rem",
    backgroundColor: "#fff",
    borderRadius: "28px",
    border: "1px solid #e0d6ff",
    boxShadow: "0 18px 44px rgba(76, 56, 170, 0.12)",
    color: "#4a4769",
  },
  label: {
    display: "block",
    marginBottom: "0.5rem",
    color: "#1d1857",
    fontWeight: 700,
    fontSize: "0.92rem",
  },
  input: {
    width: "100%",
    padding: "0.8rem 0.95rem",
    fontSize: "1rem",
    border: "1.5px solid #e0d6ff",
    borderRadius: "14px",
    boxSizing: "border-box",
    color: "#1d1857",
    background: "#fff",
  },
  button: {
    width: "100%",
    padding: "0.9rem 1.35rem",
    marginTop: "1.5rem",
    background: "#6a4be8",
    color: "#fff",
    fontWeight: 700,
    fontSize: "1rem",
    border: "none",
    borderRadius: "999px",
    cursor: "pointer",
    boxShadow: "0 10px 24px rgba(106, 75, 232, 0.32)",
  },
  linkText: { marginTop: "1rem", fontSize: "0.92rem", textAlign: "center", color: "#6c6989" },
  link: { color: "#6a4be8", textDecoration: "none", fontWeight: 700 },
  noticeBox: {
    marginBottom: "1.25rem",
    padding: "0.9rem 1rem",
    background: "#fffbeb",
    border: "1px solid #fcd34d",
    borderRadius: "8px",
    color: "#78350f",
    fontSize: "0.9rem",
    lineHeight: 1.5,
  },
  noticeButton: {
    width: "100%",
    padding: "0.6rem",
    backgroundColor: "#b45309",
    color: "white",
    fontWeight: "bold",
    border: "none",
    borderRadius: "6px",
    fontSize: "0.9rem",
  },
};

export default function LoginPage() {
  return (
    <Suspense fallback={<main className="login-page" style={{ padding: '2rem', textAlign: 'center' }}>Cargando…</main>}>
      <LoginPageInner />
    </Suspense>
  );
}
