/**
 * Backfill único de usuarios registrados hacia la lista Brevo «Registrados DRALO» (ID 3).
 *
 * Por defecto solo simula (dry-run). No envía nada a Brevo.
 *
 *   node --loader ./scripts/alias-loader.mjs scripts/brevo-backfill-registered.mjs
 *   node --loader ./scripts/alias-loader.mjs scripts/brevo-backfill-registered.mjs --apply
 *
 * --apply escribe en Brevo. No lo uses contra producción salvo que lo pidas de forma explícita.
 * No dispara emails de bienvenida.
 */
import { loadEnvLocal } from './load-env-local.mjs';

loadEnvLocal();

import { createClient } from '@supabase/supabase-js';
import { getSupabaseServiceRoleKey, getSupabaseUrl } from '@/lib/supabaseEnv';
import {
  evaluateBrevoSyncEligibility,
  getBrevoApiKey,
  getBrevoContactByEmail,
  isUnsubscribedFromRegisteredList,
  syncRegisteredUserToBrevo,
} from '@/lib/brevo/contacts';

const APPLY = process.argv.includes('--apply');
const PAGE_SIZE = 200;

function increment(map, reason) {
  map[reason] = (map[reason] || 0) + 1;
}

async function loadUsers(adminClient) {
  const users = [];
  let from = 0;
  while (true) {
    const { data, error } = await adminClient
      .from('Usuarios_y_Perfil_users')
      .select('id, email, nombre, plan_id, creado_en, consentimiento_comercial')
      .order('creado_en', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw new Error('No se pudieron leer los usuarios registrados.');
    const rows = data || [];
    users.push(...rows);
    if (rows.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }
  return users;
}

async function main() {
  const supabaseUrl = getSupabaseUrl();
  const serviceRole = getSupabaseServiceRoleKey();
  if (!supabaseUrl || !serviceRole) {
    console.error('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY.');
    process.exit(1);
  }

  const apiKey = getBrevoApiKey();
  if (APPLY && !apiKey) {
    console.error('Falta BREVO_API_KEY. El backfill real no puede ejecutarse.');
    process.exit(1);
  }

  const adminClient = createClient(supabaseUrl, serviceRole, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const users = await loadUsers(adminClient);
  const skipped = {};
  let uploaded = 0;
  let wouldUpload = 0;
  let failed = 0;

  console.info(APPLY ? 'Modo APPLY: se escribirá en Brevo.' : 'Modo dry-run: no se escribe en Brevo.');
  console.info(`Usuarios leídos: ${users.length}`);

  for (const user of users) {
    const eligibility = evaluateBrevoSyncEligibility(user);
    if (!eligibility.ok) {
      increment(skipped, eligibility.reason);
      continue;
    }

    if (apiKey) {
      try {
        const existing = await getBrevoContactByEmail({ email: eligibility.email, apiKey });
        if (!existing.ok) {
          increment(skipped, 'contact-lookup');
          failed += 1;
          continue;
        }
        if (existing.contact && isUnsubscribedFromRegisteredList(existing.contact)) {
          increment(skipped, 'unsubscribed');
          continue;
        }
      } catch {
        increment(skipped, 'contact-lookup');
        failed += 1;
        continue;
      }
    }

    if (!APPLY) {
      wouldUpload += 1;
      continue;
    }

    const result = await syncRegisteredUserToBrevo(adminClient, { userId: user.id });
    if (result.skipped) {
      increment(skipped, result.reason || 'skipped');
      continue;
    }
    if (!result.ok) {
      increment(skipped, result.reason || 'sync-failed');
      failed += 1;
      continue;
    }
    uploaded += 1;
  }

  const skippedTotal = Object.values(skipped).reduce((sum, n) => sum + n, 0);
  console.info('--- Resumen backfill Brevo ---');
  console.info(`Subidos: ${uploaded}`);
  console.info(`Pendientes de subir (dry-run): ${wouldUpload}`);
  console.info(`Omitidos: ${skippedTotal}`);
  for (const [reason, count] of Object.entries(skipped)) {
    console.info(`  - ${reason}: ${count}`);
  }
  console.info(`Fallos: ${failed}`);
  if (!apiKey) {
    console.info('BREVO_API_KEY no está definida: no se consultaron bajas en Brevo.');
  }
}

main().catch((err) => {
  console.error('Backfill Brevo interrumpido:', err?.message || 'error');
  process.exit(1);
});
