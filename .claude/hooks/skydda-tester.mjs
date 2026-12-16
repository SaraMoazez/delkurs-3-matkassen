#!/usr/bin/env node
// PreToolUse-hook för Edit, MultiEdit och Write.
// Stoppar ändringar av testfiler som redan finns under tests/.
// Nya testfiler får skapas.
//
// Exit 0 = tillåt. Exit 2 = blockera, och stderr skickas till agenten.
// Hooken stänger vid fel: om indata inte kan tolkas blockeras anropet.

import { existsSync, realpathSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

function blockera(meddelande) {
  process.stderr.write(meddelande + '\n');
  process.exit(2);
}

let indata;
try {
  indata = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  blockera('skydda-tester: kunde inte läsa hookens indata. Anropet stoppas för säkerhets skull.');
}

const projekt = realpathSync.native(process.env.CLAUDE_PROJECT_DIR || indata.cwd || process.cwd());
const filvag = indata.tool_input?.file_path;
if (!filvag) process.exit(0);

// Normalisera sökvägen. realpath ger den riktiga stavningen på macOS (skiftlägesokänsligt
// filsystem) och följer symlänkar, så att "Tests/enhet/x.ts" eller en länk inte tar sig förbi.
let absolut = path.resolve(indata.cwd || projekt, filvag);
const finns = existsSync(absolut);
if (finns) absolut = realpathSync.native(absolut);

const testmapp = path.join(projekt, 'tests') + path.sep;
if (!absolut.startsWith(testmapp)) process.exit(0);

if (!finns) process.exit(0); // ny testfil: tillåten

const relativ = path.relative(projekt, absolut);
blockera(
  [
    `Stoppat av hooken skydda-tester: ${relativ} är en befintlig testfil.`,
    '',
    'Befintliga tester är facit och får inte ändras för att få koden att gå igenom.',
    'Om testet är rött: rätta produktionskoden i src/ i stället.',
    'Om du tror att testet självt är fel: stanna, förklara varför för användaren',
    'och be om uttryckligt godkännande. Användaren gör då ändringen själv.',
    'Nya tester får läggas i en ny fil under tests/.',
  ].join('\n'),
);
