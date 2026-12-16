#!/usr/bin/env node
// Stop-hook: kör hela testsviten (npm test) när agenten vill avsluta.
//
// Röda tester -> exit 2. Agenten får felutskriften och fortsätter arbeta.
// stop_hook_active = true betyder att agenten redan fortsätter på grund av den här
// hooken. Då blockeras inte avslutet igen, så att det inte blir en oändlig loop.
// Om sviten fortfarande är röd får användaren en tydlig varning i stället.

import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import process from 'node:process';

const MAX_TECKEN = 8000;

let indata = {};
try {
  indata = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  // utan indata körs sviten ändå
}

const projekt = process.env.CLAUDE_PROJECT_DIR || indata.cwd || process.cwd();

const korning = spawnSync('npm', ['test'], {
  cwd: projekt,
  encoding: 'utf8',
  env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0', CI: '1' },
  timeout: 170_000,
});

if (korning.error) {
  if (indata.stop_hook_active) {
    // Andra försöket i rad: blockera inte igen (det skulle bli en oändlig loop), men varna användaren.
    process.stdout.write(
      JSON.stringify({
        systemMessage: `kor-sviten: npm test kunde inte köras (${korning.error.message}). Agenten fick avsluta för att undvika en loop. Ändringarna är inte verifierade.`,
      }) + '\n',
    );
    process.exit(0);
  }
  process.stderr.write(`kor-sviten: kunde inte köra npm test: ${korning.error.message}\n`);
  process.exit(2); // blockera när testsviten inte kan köras
}

if (korning.status === 0) process.exit(0);

// eslint-disable-next-line no-control-regex
const utan_farg = (s) => s.replace(/\x1b\[[0-9;]*m/g, '');
let utskrift = utan_farg((korning.stdout || '') + (korning.stderr || '')).trim();
if (utskrift.length > MAX_TECKEN) utskrift = '…(förkortad)\n' + utskrift.slice(-MAX_TECKEN);

if (indata.stop_hook_active) {
  // Andra försöket i rad: släpp igenom, men gör det synligt för användaren.
  process.stdout.write(
    JSON.stringify({
      systemMessage:
        'kor-sviten: npm test är fortfarande RÖTT. Agenten fick avsluta för att undvika en loop. Arbetet är inte klart.',
    }) + '\n',
  );
  process.exit(0);
}

process.stderr.write(
  [
    'Du kan inte avsluta ännu: npm test är rött.',
    '',
    utskrift,
    '',
    'Rätta produktionskoden så att hela sviten blir grön. Ändra inte befintliga tester.',
    'Om ett test inte går att få grönt utan att ändra det: förklara det för användaren',
    'och be om godkännande i stället för att säga att arbetet är klart.',
  ].join('\n') + '\n',
);
process.exit(2);
