import { spawn } from 'node:child_process';
import { createWriteStream, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Kör uppgifterna i matning/uppgifter.json med Claude Code och sparar ett spår per körning.
// Kör: MODELL=<modell> npm run matning -- <antal körningar per uppgift> [del av uppgiftens namn]
//
// En uppgift i matning/uppgifter.json:
//   { "namn": "us2-med", "prompt": "/testplan US-2" }
//   { "namn": "us2-utan", "prompt": "Ta fram en testplan för ...", "skills": false }
//
// skills: false   agenten körs utan skills, för jämförelsen med och utan.
//
// Alla uppgifter körs i projektets arbetskatalog med projektets inställningar, inte med dina
// egna. Det som mäts är riggen i repot. Agenten ser samma filer, dokumentation och projektminne
// i båda grupperna. MODELL måste sättas, så att alla körningar i en mätning får samma modell.
//
// Efter varje körning skrivs tid, turer och kostnad ut, och modellen och skillen kontrolleras.

type Uppgift = {
  namn: string;
  prompt: string;
  skills?: boolean;
};

type Rad = { type?: string; subtype?: string; [nyckel: string]: unknown };

const [antalText, urval = ''] = process.argv.slice(2);
const antal = Number(antalText);
if (!Number.isInteger(antal) || antal < 1) {
  console.error(
    'Användning: MODELL=<modell> npm run matning -- <antal per uppgift> [del av namnet]',
  );
  process.exit(1);
}
const modell = process.env.MODELL;
if (!modell || !/^[a-z0-9.-]+$/i.test(modell)) {
  console.error(
    'Sätt MODELL, till exempel MODELL=claude-opus-5-5, så att alla körningar får samma modell.',
  );
  process.exit(1);
}

const uppgifter: Uppgift[] = JSON.parse(readFileSync('matning/uppgifter.json', 'utf8'));
const valda = uppgifter.filter((u) => u.namn.includes(urval));
mkdirSync('matning/korningar', { recursive: true });

function kontrollera(rader: Rad[], skills: boolean): string[] {
  const start = rader.find((r) => r.type === 'system' && r.subtype === 'init') ?? {};
  const listade = (start.skills as string[] | undefined) ?? [];
  const minne = (start.memory_paths as { auto?: string } | undefined)?.auto;
  console.log(
    `  modell ${String(start.model)} · skillen testplan ${listade.includes('testplan') ? 'finns' : 'saknas'} · minne ${minne ?? 'inget'}`,
  );

  const varningar: string[] = [];
  if (start.model !== modell) varningar.push(`modellen är ${String(start.model)}, inte ${modell}`);
  if (skills !== listade.includes('testplan')) {
    varningar.push(`skillen testplan ${skills ? 'saknas' : 'finns'} i sessionen`);
  }
  return varningar;
}

function kor(uppgift: Uppgift, nr: number): Promise<void> {
  const namn = `${uppgift.namn}-${nr}`;
  const sparfil = `matning/korningar/${namn}.jsonl`;
  const flaggor = ['-p', '--output-format', 'stream-json', '--verbose'];
  // Bara projektets inställningar och projektets MCP-servrar, inte de som hör till ditt konto.
  flaggor.push('--setting-sources', 'project,local', '--strict-mcp-config');
  if (existsSync('.mcp.json')) flaggor.push('--mcp-config', resolve('.mcp.json'));
  if (uppgift.skills === false) flaggor.push('--disable-slash-commands');
  flaggor.push('--model', modell as string);

  return new Promise((klar) => {
    // Utan skal: argumenten skickas som de är och tolkas inte av någon shell.
    const agent = spawn('claude', flaggor, { stdio: ['pipe', 'pipe', 'inherit'] });
    const fil = createWriteStream(sparfil);
    agent.stdout.pipe(fil);
    agent.stdin.end(uppgift.prompt);
    fil.on('close', () => {
      const rader: Rad[] = readFileSync(sparfil, 'utf8')
        .trim()
        .split('\n')
        .filter(Boolean)
        .map((rad) => JSON.parse(rad) as Rad);
      const r = rader.at(-1) ?? {};
      const sekunder = Math.round(Number(r.duration_ms ?? 0) / 1000);
      const kostnad = Number(r.total_cost_usd ?? 0).toFixed(2);
      console.log(
        `${namn}: ${String(r.subtype ?? 'inget resultat')} · ${String(r.num_turns ?? '?')} turer · ${sekunder} s · cirka ${kostnad} USD`,
      );
      for (const varning of kontrollera(rader, uppgift.skills !== false)) {
        console.log(`  VARNING: ${varning}`);
      }
      klar();
    });
  });
}

for (const uppgift of valda) {
  for (let nr = 1; nr <= antal; nr++) await kor(uppgift, nr);
}
console.log(`\nSpåren ligger i matning/korningar. Läs ett med: npm run spar -- <fil>`);
