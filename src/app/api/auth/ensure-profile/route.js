import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import {
  getSupabaseAnonKey,
  getSupabaseServiceRoleKey,
  getSupabaseUrl,
} from '@/lib/supabaseEnv';
import { pickRandomMascotVariant } from '@/lib/profileDefaultAvatar';
import { maybeSendWelcomeRegistrationEmail } from '@/lib/welcomeRegistrationEmail';
import { notifyAdminsOfRegistration, isRecentSignup } from '@/lib/notifyAdminsOfRegistration';
import { syncRegisteredUserToBrevoSafe } from '@/lib/brevo/contacts';
import { maybeGrantProLaunch } from '@/lib/proLaunchOffer';
import { persistSignupAttribution } from '@/lib/signupAttribution';
import {
  normalizeRegistrationDeviceType,
  persistRegistrationDevice,
} from '@/lib/registrationDevice';

async function persistRecentSignupAttribution(adminClient, user, body) {
  if (!isRecentSignup(user?.created_at)) return;
  try {
    await persistSignupAttribution(adminClient, {
      userId: user.id,
      visitorId: body?.visitorId,
      body,
    });
  } catch (err) {
    console.error('api/auth/ensure-profile attribution:', err?.message || 'error');
  }
}

async function persistRecentMarketingConsent(adminClient, user, acceptedMarketing) {
  if (typeof acceptedMarketing !== 'boolean') return;
  if (!isRecentSignup(user?.created_at)) return;
  const { error } = await adminClient
    .from('Usuarios_y_Perfil_users')
    .update({ consentimiento_comercial: acceptedMarketing })
    .eq('id', user.id);
  if (error) {
    console.error('api/auth/ensure-profile marketing consent:', error.message || 'error');
  }
}

async function grantProLaunchForAuthUser(adminClient, user) {
  if (!user?.email) return;
  const nombre =
    user.user_metadata?.name ||
    user.user_metadata?.full_name ||
    user.user_metadata?.nombre ||
    '';
  try {
    const promo = await maybeGrantProLaunch(adminClient, {
      userId: user.id,
      email: user.email,
      nombre,
      createdAt: user.created_at,
      role: user.user_metadata?.role,
    });
    if (promo.granted) {
      console.info(
        `api/auth/ensure-profile pro launch: slot ${promo.slotNumber} → ${user.email}`,
      );
    }
  } catch (err) {
    console.error('api/auth/ensure-profile pro launch:', err);
  }
}

const supabaseUrl = getSupabaseUrl();
const supabaseAnonKey = getSupabaseAnonKey();
const supabaseServiceRoleKey = getSupabaseServiceRoleKey();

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

export async function POST(req) {
  try {
    if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceRoleKey) {
      return NextResponse.json({ error: 'Servidor no configurado.' }, { status: 503 });
    }

    const authHeader = req.headers.get('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return NextResponse.json({ error: 'No autenticado.' }, { status: 401 });
    }

    const authClient = createClient(supabaseUrl, supabaseAnonKey);
    const { data: authData, error: authError } = await authClient.auth.getUser(token);
    if (authError || !authData?.user?.id) {
      return NextResponse.json({ error: 'Sesión inválida.' }, { status: 401 });
    }

    const user = authData.user;
    const adminClient = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    let body = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    const registrationDevice =
      normalizeRegistrationDeviceType(body?.deviceType) ||
      normalizeRegistrationDeviceType(user.user_metadata?.registration_device);

    const { data: existing } = await adminClient
      .from('Usuarios_y_Perfil_users')
      .select('id')
      .eq('id', user.id)
      .maybeSingle();

    if (existing?.id) {
      const { data: profileRow } = await adminClient
        .from('Usuarios_y_Perfil_profiles')
        .select('mascot_variant')
        .eq('user_id', user.id)
        .maybeSingle();

      if (profileRow?.mascot_variant == null) {
        const mascotVariant = pickRandomMascotVariant();
        await adminClient
          .from('Usuarios_y_Perfil_profiles')
          .update({ mascot_variant: mascotVariant })
          .eq('user_id', user.id);
      }

      await grantProLaunchForAuthUser(adminClient, user);
      await persistRegistrationDevice(adminClient, user.id, registrationDevice);
      await persistRecentMarketingConsent(adminClient, user, body?.acceptedMarketing);
      await persistRecentSignupAttribution(adminClient, user, body);
      const welcomeMail = await maybeSendWelcomeRegistrationEmail(adminClient, user);
      try {
        await notifyAdminsOfRegistration(adminClient, {
          userId: user.id,
          email: user.email,
          nombre:
            user.user_metadata?.name ||
            user.user_metadata?.full_name ||
            user.user_metadata?.nombre ||
            '',
          createdAt: user.created_at,
        });
      } catch (err) {
        console.error('api/auth/ensure-profile admin notice:', err);
      }
      try {
        await syncRegisteredUserToBrevoSafe(adminClient, { userId: user.id });
      } catch (err) {
        console.error('api/auth/ensure-profile brevo:', err?.message || 'error');
      }
      return NextResponse.json({
        ok: true,
        created: false,
        welcomeEmailSent: Boolean(welcomeMail?.sent || welcomeMail?.queued),
        welcomeEmailSkipped: Boolean(welcomeMail?.skipped),
      });
    }

    const rolId = await resolveStudentRoleId(adminClient);
    const { error: upsertError } = await adminClient.from('Usuarios_y_Perfil_users').upsert(
      {
        id: user.id,
        email: user.email || null,
        rol_id: rolId,
        activo: true,
      },
      { onConflict: 'id' },
    );

    if (upsertError) {
      return NextResponse.json({ error: upsertError.message }, { status: 500 });
    }

    const mascotVariant = pickRandomMascotVariant();
    await adminClient.from('Usuarios_y_Perfil_profiles').upsert(
      {
        user_id: user.id,
        idioma_preferido: 'es',
        mascot_variant: mascotVariant,
      },
      { onConflict: 'user_id', ignoreDuplicates: true },
    );

    await persistRecentMarketingConsent(adminClient, user, body?.acceptedMarketing);
    await persistRecentSignupAttribution(adminClient, user, body);

    if (user.email) {
      await maybeSendWelcomeRegistrationEmail(adminClient, user);
      try {
      await notifyAdminsOfRegistration(adminClient, {
        userId: user.id,
        email: user.email,
        nombre:
          user.user_metadata?.name ||
          user.user_metadata?.full_name ||
          user.user_metadata?.nombre ||
          '',
      });
      } catch (err) {
        console.error('api/auth/ensure-profile admin notice:', err);
      }
    }

    try {
      await syncRegisteredUserToBrevoSafe(adminClient, { userId: user.id });
    } catch (err) {
      console.error('api/auth/ensure-profile brevo:', err?.message || 'error');
    }

    await grantProLaunchForAuthUser(adminClient, user);
    await persistRegistrationDevice(adminClient, user.id, registrationDevice);

    return NextResponse.json({ ok: true, created: true });
  } catch (err) {
    console.error('api/auth/ensure-profile:', err);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}
