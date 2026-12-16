#!/usr/bin/env node
// PostToolUse-hook för Edit, MultiEdit och Write.
// När en fil under src/, tests/enhet/ eller tests/integration/ har ändrats körs de
// tester som berörs av filen med `vitest related`. E2e-testerna körs inte här
// (de ligger utanför vitest.config.ts och körs med npm run test:e2e).
//
// Exit 0 = gröna tester eller filen berör inga tester.
// Exit 2 = röda tester, och felutskriften skickas till agenten via stderr.

import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const MAX_TECKEN = 6000;

let indata;
try {
  indata = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  process.exit(0); // inget att köra om indata saknas
}

const projekt = process.env.CLAUDE_PROJECT_DIR || indata.cwd || process.cwd();
const filvag = indata.tool_input?.file_path;
if (!filvag) process.exit(0);

const relativ = path.relative(projekt, path.resolve(indata.cwd || projekt, filvag)).split(path.sep).join('/');
const bevakade = ['src/', 'tests/enhet/', 'tests/integration/'];
if (!bevakade.some((mapp) => relativ.startsWith(mapp))) process.exit(0);
if (!/\.(ts|mts|js|mjs)$/.test(relativ)) process.exit(0);

const vitest = path.join(projekt, 'node_modules', '.bin', 'vitest');
const korning = spawnSync(vitest, ['related', relativ, '--run', '--passWithNoTests'], {
  cwd: projekt,
  encoding: 'utf8',
  env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0', CI: '1' },
  timeout: 110_000,
});

if (korning.error) {
  // Vitest gick inte att starta: ändringen är inte verifierad. Blockera.
  process.stderr.write(`kor-berorda-tester: kunde inte starta vitest: ${korning.error.message}\n`);
  process.exit(2);
}

if (korning.status === 0) process.exit(0);

// eslint-disable-next-line no-control-regex
const utan_farg = (s) => s.replace(/\x1b\[[0-9;]*m/g, '');
let utskrift = utan_farg((korning.stdout || '') + (korning.stderr || '')).trim();
if (utskrift.length > MAX_TECKEN) utskrift = '…(förkortad)\n' + utskrift.slice(-MAX_TECKEN);

process.stderr.write(
  [
    `Röda tester efter ändringen i ${relativ} (vitest related ${relativ}):`,
    '',
    utskrift,
    '',
    'Rätta produktionskoden så att testerna blir gröna. Ändra inte befintliga tester.',
  ].join('\n') + '\n',
);
process.exit(2);
