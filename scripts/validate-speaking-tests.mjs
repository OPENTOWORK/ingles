/**
 * Local audit of speaking tests. Read-only: it does not call Supabase or deploy.
 *
 *   node --loader ./scripts/alias-loader.mjs scripts/validate-speaking-tests.mjs
 */
import { mkdirSync, writeFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { auditSpeakingContent } from '../src/features/speaking/domain/speaking-content-audit.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'scripts', 'generated');
mkdirSync(outDir, { recursive: true });

const report = auditSpeakingContent(root);
const outPath = path.join(outDir, 'speaking-content-audit.json');
writeFileSync(outPath, JSON.stringify(report, null, 2));

console.log(JSON.stringify({
  ok: report.ok,
  errors: report.errors.length,
  gaps: report.gaps.length,
  report: outPath,
}, null, 2));

if (report.gaps.length) {
  console.log('\nIdentified gaps (content not in the project, not invented):');
  for (const gap of report.gaps) console.log(`- ${gap.scope}: ${gap.detail}`);
}
if (report.errors.length) {
  console.error('\nSpeaking audit errors:');
  for (const error of report.errors) console.error(`- ${error.code} ${error.scope}: ${error.detail}`);
  process.exit(1);
}
