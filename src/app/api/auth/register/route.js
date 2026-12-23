import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getSupabaseServiceRoleKey, getSupabaseUrl } from '@/lib/supabaseEnv';
import { pickRandomMascotVariant } from '@/lib/profileDefaultAvatar';
import { dispatchAutomatedEmail } from '@/lib/dispatchAutomatedEmail';
import { notifyAdminsOfRegistration } from '@/lib/notifyAdminsOfRegistration';
import { maybeGrantProLaunch } from '@/lib/proLaunchOffer';
import { AUTOMATED_EMAIL_TRIGGERS } from '@/lib/automatedEmailTriggers';
import { generateAuthActionLink, getPublicSiteOrigin } from '@/lib/authActionLinks';
import { markReferralRegistered } from '@/lib/referrals';
import { isValidVisitorId } from '@/lib/marketing/crm/constants';
import { registrationEventId } from '@/lib/meta/events';
import { sendMetaConversion } from '@/lib/meta/conversionsApi';
import { isIosNativeAppUserAgent } from '@/lib/iosNativeApp';
import { persistSignupAttribution, fbcFromClick } from '@/lib/signupAttribution';
import { syncRegisteredUserToBrevoSafe } from '@/lib/brevo/contacts';
import { queueGoogleOfflineSignup } from '@/lib/google/offlineConversions';
import { isMarketingMeasurementHost, requestHostname } from '@/lib/marketingHost';
import {
  inferDeviceTypeFromUserAgent,
  normalizeRegistrationDeviceType,
  persistRegistrationDevice,
} from '@/lib/registrationDevice';

export const maxDuration = 30;

const supabaseUrl = getSupabaseUrl();
const supabaseServiceRoleKey = getSupabaseServiceRoleKey();

const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_IP = 40;
const MAX_BUCKETS = 5000;
/** Espera máxima por el correo de confirmación: nunca debe tumbar el registro. */
const SIGNUP_EMAIL_TIMEOUT_MS = 15000;
/** Dónde aterriza quien pulsa el enlace de confirmación. */
const CONFIRMATION_NEXT_PATH = '/ejercicios-b2-first/reading-and-use-of-english';

/** El envío se hace dentro de la petición: en serverless nada sobrevive a la respuesta. */
function withTimeout(promise, ms) {
  return Promise.race([promise, new Promise((resolve) => setTimeout(() => resolve(null), ms))]);
}

/** @type {Map<string, { n: number, reset: number }>} */
const ipBuckets = new Map();

function clientIp(req) {
  const xf = req.headers.get('x-forwarded-for');
  if (xf) {
    const first = xf.split(',')[0].trim().slice(0, 64);
    if (first) return first;
  }
  return req.headers.get('x-real-ip')?.trim().slice(0, 64) || '';
}

function pruneBuckets(now) {
  for (const [key, bucket] of ipBuckets) {
    if (now > bucket.reset) ipBuckets.delete(key);
  }
  if (ipBuckets.size > MAX_BUCKETS) ipBuckets.clear();
}

/**
 * Reserva un intento; false si se superó el máximo por IP.
 * Sin IP identificable no se limita: colegios y redes con NAT compartirían un
 * único cubo y bloquearían a todo el mundo.
 */
function tryConsumeRate(ip) {
  if (!ip) return true;

  const now = Date.now();
  pruneBuckets(now);

  let b = ipBuckets.get(ip);
  if (!b || now > b.reset) {
    b = { n: 0, reset: now + WINDOW_MS };
    ipBuckets.set(ip, b);
  }
  if (b.n >= MAX_PER_IP) return false;
  b.n += 1;
  return true;
}

/** Devuelve el intento al cubo cuando el fallo no es culpa de quien se registra. */
function refundRate(ip) {
  if (!ip) return;
  const b = ipBuckets.get(ip);
  if (b && b.n > 0) b.n -= 1;
}

/** Traduce los errores de Supabase Auth para que el usuario sepa qué corregir. */
function translateAuthError(error) {
  const msg = String(error?.message || '').toLowerCase();
  if (msg.includes('password') && (msg.includes('short') || msg.includes('least'))) {
    return 'La contraseña es demasiado corta. Usa al menos 8 caracteres, con una mayúscula, una minúscula y un número.';
  }
  if (msg.includes('password')) {
    return 'La contraseña no cumple los requisitos de seguridad. Usa al menos 8 caracteres, con una mayúscula, una minúscula y un número.';
  }
  if (msg.includes('invalid') && msg.includes('email')) {
    return 'El email no es válido. Revisa que esté bien escrito.';
  }
  if (msg.includes('rate limit') || msg.includes('too many')) {
    return 'Hemos recibido demasiadas peticiones seguidas. Espera un minuto y vuelve a intentarlo.';
  }
  return error?.message || 'No se pudo crear la cuenta.';
}

const isValidEmail = (value) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim().toLowerCase());

function passwordOk(p) {
  return (
    typeof p === 'string' &&
    p.length >= 8 &&
    /[A-Z]/.test(p) &&
    /[a-z]/.test(p) &&
    /\d/.test(p)
  );
}

async function resolveStudentRoleId(adminClient) {
  const candidates = ['Alumno', 'alumno', 'student', 'Student', 'Alumno/a'];
  for (const nombre of candidates) {
    const { data } = await adminClient
      .from('Usuarios_y_Perfil_roles')
      .select('id')
      .eq('nombre', nombre)
      .maybeSingle();
    if (data?.id) return data.id;
  }
  const { data } = await adminClient
    .from('Usuarios_y_Perfil_roles')
    .select('id')
    .ilike('nombre', '%alumn%')
    .limit(1)
    .maybeSingle();
  return data?.id || null;
}

async function persistMarketingConsent(adminClient, userId, email, marketingAccepted) {
  const attempts = [
    () =>
      adminClient
        .from('Usuarios_y_Perfil_users')
        .update({ consentimiento_comercial: marketingAccepted })
        .eq('id', userId),
    () =>
      adminClient
        .from('Usuarios_y_Perfil_users')
        .update({ marketing_updates: marketingAccepted })
        .eq('id', userId),
    () =>
      adminClient.from('Usuarios_y_Perfil_users').upsert(
        {
          id: userId,
          email,
          consentimiento_comercial: marketingAccepted,
        },
        { onConflict: 'id' }
      ),
  ];
  for (const run of attempts) {
    try {
      const { error } = await run();
      if (!error) return;
    } catch {
      /* siguiente */
    }
  }
}

export async function POST(req) {
  try {
    if (!supabaseUrl || !supabaseServiceRoleKey) {
      return NextResponse.json(
        { error: 'Registro por servidor no configurado.', code: 'NO_SERVICE_ROLE' },
        { status: 503 }
      );
    }

    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Cuerpo inválido' }, { status: 400 });
    }

    const email = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');
    const nombre = String(body?.nombre || body?.name || '').trim().slice(0, 120);
    const acceptedTerms = Boolean(body?.acceptedTerms);
    const acceptedDataProtection = Boolean(body?.acceptedDataProtection);
    const acceptedMarketing = Boolean(body?.acceptedMarketing);
    const referralToken = String(body?.referralToken || body?.ref || '').trim();
    let registrationDevice = normalizeRegistrationDeviceType(body?.deviceType || body?.registrationDevice);
    if (!registrationDevice) {
      registrationDevice = inferDeviceTypeFromUserAgent(req.headers.get('user-agent'));
    }

    if (!acceptedTerms || !acceptedDataProtection) {
      return NextResponse.json(
        { error: 'Debes aceptar términos y protección de datos.' },
        { status: 400 }
      );
    }

    if (!isValidEmail(email)) {
      return NextResponse.json({ error: 'Email no válido.' }, { status: 400 });
    }

    if (!passwordOk(password)) {
      return NextResponse.json(
        {
          error:
            'La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número.',
        },
        { status: 400 }
      );
    }

    const ip = clientIp(req);
    if (!tryConsumeRate(ip)) {
      return NextResponse.json(
        {
          error:
            'Demasiados intentos de registro desde esta conexión. Prueba de nuevo en una hora o contacta con soporte.',
          code: 'RATE_LIMIT',
        },
        { status: 429 }
      );
    }

    const adminClient = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const legal_acceptance = {
      terms_and_conditions: true,
      data_protection: true,
      marketing_updates: acceptedMarketing,
      accepted_at: new Date().toISOString(),
    };

    // `generateLink` de tipo signup crea la cuenta SIN confirmar y devuelve el
    // token en la misma llamada: nadie entra sin verificar antes su correo.
    const origin = getPublicSiteOrigin(req);
    const signup = await generateAuthActionLink(adminClient, {
      type: 'signup',
      email,
      password,
      origin,
      next: CONFIRMATION_NEXT_PATH,
      data: {
        role: 'student',
        ...(nombre ? { name: nombre } : {}),
        legal_acceptance,
        ...(registrationDevice ? { registration_device: registrationDevice } : {}),
      },
    });

    if (!signup.user?.id) {
      if (signup.alreadyRegistered) {
        return NextResponse.json(
          {
            error:
              'Ya existe una cuenta con este email. Inicia sesión o usa "¿Has olvidado tu contraseña?".',
            code: 'EMAIL_EXISTS',
          },
          { status: 409 }
        );
      }
      refundRate(ip);
      return NextResponse.json({ error: translateAuthError(signup.rawError) }, { status: 400 });
    }

    const userId = signup.user.id;
    const visitorId = String(body?.visitorId || '').trim();
    if (isValidVisitorId(visitorId)) {
      const { error: linkError } = await adminClient
        .from('marketing_visitors')
        .update({
          user_id: userId,
          identified_at: new Date().toISOString(),
        })
        .eq('visitor_id', visitorId)
        .is('user_id', null);
      if (linkError) console.error('api/auth/register visitor link:', linkError);
    }

    try {
      await persistSignupAttribution(adminClient, {
        userId,
        visitorId,
        body,
      });
    } catch (err) {
      console.error('api/auth/register attribution:', err);
    }

    // A partir de aquí la cuenta ya existe: ningún fallo posterior puede
    // devolver error, o el usuario quedaría sin poder registrarse ni entrar.
    let confirmationEmailSent = false;

    try {
      // Un trigger de auth.users ya crea la fila de aplicación y el perfil.
      // Aquí solo rellenamos lo que el trigger no sabe, sin pisar sus valores.
      const rolId = await resolveStudentRoleId(adminClient);

      const appUserRow = {
        id: userId,
        email,
        activo: true,
        consentimiento_comercial: acceptedMarketing,
      };
      if (nombre) appUserRow.nombre = nombre;
      if (rolId) appUserRow.rol_id = rolId;

      const { error: appUserError } = await adminClient
        .from('Usuarios_y_Perfil_users')
        .upsert(appUserRow, { onConflict: 'id' });
      if (appUserError) {
        console.error('api/auth/register app user row:', appUserError);
      }

      await persistMarketingConsent(adminClient, userId, email, acceptedMarketing);
      await persistRegistrationDevice(adminClient, userId, registrationDevice);

      const { data: profileRow } = await adminClient
        .from('Usuarios_y_Perfil_profiles')
        .select('mascot_variant, idioma_preferido')
        .eq('user_id', userId)
        .maybeSingle();

      const profilePatch = {};
      if (profileRow?.mascot_variant == null) {
        profilePatch.mascot_variant = pickRandomMascotVariant();
      }
      if (!profileRow?.idioma_preferido) {
        profilePatch.idioma_preferido = 'es';
      }

      if (Object.keys(profilePatch).length) {
        await adminClient
          .from('Usuarios_y_Perfil_profiles')
          .upsert({ user_id: userId, ...profilePatch }, { onConflict: 'user_id' });
      }
    } catch (err) {
      console.error('api/auth/register post-creación:', err);
    }

    try {
      await markReferralRegistered({
        userId,
        email,
        referralToken: referralToken || undefined,
      });
    } catch (err) {
      console.error('api/auth/register referral:', err);
    }

    try {
      const promo = await maybeGrantProLaunch(adminClient, {
        userId,
        email,
        nombre,
        createdAt: signup.user.created_at,
        role: 'student',
        sendEmail: false,
      });
      if (promo.granted) {
        console.info(
          `api/auth/register pro launch: slot ${promo.slotNumber} → ${email}`,
        );
      }
    } catch (err) {
      console.error('api/auth/register pro launch:', err);
    }

    // Solo la confirmación: la bienvenida y el aviso de Plan Plus los envía
    // /api/auth/ensure-profile cuando el alumno entra con el email ya confirmado.
    try {
      const [confirmationMail] = await Promise.all([
        withTimeout(
          dispatchAutomatedEmail({
            adminClient,
            triggerEvent: AUTOMATED_EMAIL_TRIGGERS.USER_EMAIL_CONFIRMATION,
            to: email,
            variables: { email, nombre, action_url: signup.url },
          }),
          SIGNUP_EMAIL_TIMEOUT_MS,
        ),
        withTimeout(
          notifyAdminsOfRegistration(adminClient, { userId, email, nombre }).catch((err) => {
            console.error('api/auth/register admin notice:', err);
            return null;
          }),
          SIGNUP_EMAIL_TIMEOUT_MS,
        ),
      ]);
      confirmationEmailSent = Boolean(confirmationMail?.sent || confirmationMail?.queued);
      if (!confirmationEmailSent) {
        console.error('api/auth/register confirmation email:', confirmationMail?.error);
      }
    } catch (err) {
      console.error('api/auth/register confirmation email:', err);
    }

    try {
      await withTimeout(
        syncRegisteredUserToBrevoSafe(adminClient, { userId }),
        SIGNUP_EMAIL_TIMEOUT_MS,
      );
    } catch (err) {
      console.error('api/auth/register brevo:', err?.message || 'error');
    }

    const registrationUserAgent = req.headers.get('user-agent') || '';
    const iosRegistration =
      body?.meta?.iosApp === true || isIosNativeAppUserAgent(registrationUserAgent);
    const metaConsent = !iosRegistration && body?.meta?.consent === true;
    const hostOk = isMarketingMeasurementHost(requestHostname(req));
    const metaEventId = metaConsent ? registrationEventId(userId) : '';
    let metaSent = false;
    if (metaEventId && hostOk) {
      const forwarded = req.headers.get('x-forwarded-for');
      const attribution = body?.attribution && typeof body.attribution === 'object' ? body.attribution : {};
      const metaResult = await sendMetaConversion({
        eventName: 'CompleteRegistration',
        eventId: metaEventId,
        customData: {},
        email,
        phone: body?.phone || body?.meta?.phone || '',
        fbp: body?.meta?.fbp,
        fbc: fbcFromClick({
          fbc: body?.meta?.fbc,
          fbclid: attribution.fbclid || body?.fbclid,
          capturedAt: attribution.capturedAt,
        }),
        clientIpAddress: forwarded ? forwarded.split(',')[0].trim() : req.headers.get('x-real-ip') || '',
        clientUserAgent: registrationUserAgent,
        iosApp: iosRegistration,
        eventSourceUrl: 'https://www.dralo.es/registro/',
        consent: true,
      }).catch(() => ({ ok: false }));
      metaSent = Boolean(metaResult?.ok);
    }

    await queueGoogleOfflineSignup({
      gclid: body?.attribution?.gclid || body?.gclid,
      marketingConsent: metaConsent,
    });

    return NextResponse.json({
      ok: true,
      userId,
      metaEventId,
      metaSent,
      confirmationEmailSent,
      requiresEmailConfirmation: true,
      message: confirmationEmailSent
        ? 'Cuenta creada. Te hemos enviado un correo para confirmar tu email: ábrelo antes de iniciar sesión.'
        : 'Cuenta creada, pero no hemos podido enviar el correo de confirmación. Usa «Reenviar confirmación» en la pantalla de acceso.',
    });
  } catch (err) {
    console.error('api/auth/register:', err);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}
