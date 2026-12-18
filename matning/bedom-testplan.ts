import { readdirSync, readFileSync } from 'node:fs';

// Bedömer testplanerna för US-2 i körningarna med suffixet v2 (us2-med-v2-*, us2-utan-v2-*).
// Kör: npx tsx matning/bedom-testplan.ts
//
// Varje kriterium är en funktion som tar en körning och svarar true eller false.
// Tre kategorier:
//   Form      är planen uppställd så att den går att använda och är internt konsekvent?
//   Innehåll  stämmer de förväntade resultaten med kravet i krav/user-stories.md (US-2)?
//   Väg       hur arbetade agenten: underlag, ändringar, fel och färdiga planer?
//
// Innehållskriterierna räknar själva fram det förväntade värdet ur kravet och jämför med
// planen. De kontrollerar inte bara att ett ord eller ett belopp förekommer.

type Anrop = { verktyg: string; indata: string; fel: boolean };
type Korning = {
  namn: string;
  grupp: 'med' | 'utan';
  svar: string;
  anrop: Anrop[];
  avslut: string;
  turer: number;
  sekunder: number;
  kostnad: number;
};
type Tabell = { huvud: string[]; rader: string[][] };

// ---------- Läsa spåren ----------

function lasKorning(fil: string): Korning {
  const rader = readFileSync(`matning/korningar/${fil}`, 'utf8')
    .split('\n')
    .filter((r) => r.trim())
    .map((r) => JSON.parse(r));
  const anrop: Anrop[] = [];
  const felId = new Set<string>();
  for (const r of rader) {
    if (r.type === 'user' && Array.isArray(r.message?.content)) {
      for (const b of r.message.content) {
        if (b.type === 'tool_result' && b.is_error) felId.add(b.tool_use_id);
      }
    }
  }
  for (const r of rader) {
    if (r.type !== 'assistant') continue;
    for (const b of r.message.content) {
      if (b.type === 'tool_use') {
        anrop.push({ verktyg: b.name, indata: JSON.stringify(b.input), fel: felId.has(b.id) });
      }
    }
  }
  const slut = rader.at(-1);
  return {
    namn: fil.replace('.jsonl', ''),
    grupp: fil.includes('-med-') ? 'med' : 'utan',
    svar: String(slut.result ?? ''),
    anrop,
    avslut: String(slut.subtype ?? ''),
    turer: Number(slut.num_turns ?? 0),
    sekunder: Number(slut.duration_ms ?? 0) / 1000,
    kostnad: Number(slut.total_cost_usd ?? 0),
  };
}

// ---------- Läsa planen ----------

function tabeller(svar: string): Tabell[] {
  const resultat: Tabell[] = [];
  let block: string[][] = [];
  const spara = () => {
    if (block.length >= 2) resultat.push({ huvud: block[0], rader: block.slice(2) });
    block = [];
  };
  for (const rad of svar.split('\n')) {
    if (rad.trim().startsWith('|')) {
      block.push(
        rad
          .trim()
          .replace(/^\||\|$/g, '')
          .split('|')
          .map((c) => c.trim()),
      );
    } else spara();
  }
  spara();
  return resultat;
}

const kolumn = (t: Tabell, monster: RegExp) => t.huvud.findIndex((h) => monster.test(h));

function risktabell(svar: string): Tabell | undefined {
  return tabeller(svar).find((t) => kolumn(t, /^S$/) >= 0 && kolumn(t, /^K$/) >= 0);
}

function testfallstabell(svar: string): Tabell | undefined {
  return tabeller(svar).find((t) => kolumn(t, /^Id$/) === 0 && kolumn(t, /Förväntat/) >= 0);
}

type Testfall = { id: string; risk: string; indata: string; forvantat: string; hela: string };

function testfall(svar: string): Testfall[] {
  const t = testfallstabell(svar);
  if (!t) return [];
  const [i, r, d, f] = [/^Id$/, /^Risk/, /Indata/, /Förväntat/].map((m) => kolumn(t, m));
  return t.rader.map((c) => ({
    id: c[i] ?? '',
    risk: r >= 0 ? (c[r] ?? '') : '',
    indata: d >= 0 ? (c[d] ?? '') : '',
    forvantat: c[f] ?? '',
    hela: c.join(' | '),
  }));
}

type Risk = { id: string; kategori: string; s: number; k: number; varde: number };

function risker(svar: string): Risk[] {
  const t = risktabell(svar);
  if (!t) return [];
  const id = kolumn(t, /^Id$/);
  const kat = kolumn(t, /^Kategori$/);
  const s = kolumn(t, /^S$/);
  const k = kolumn(t, /^K$/);
  const v = kolumn(t, /S\s*[×x]\s*K|Värde/);
  return t.rader.map((c) => ({
    // Id-cellen kan ha markdown runt id:t, till exempel **R15** eller R15 **nytt**.
    id: /R\d+/.exec(c[id] ?? '')?.[0] ?? '',
    kategori: kat >= 0 ? (c[kat] ?? '') : '',
    s: Number(c[s]),
    k: Number(c[k]),
    varde: v >= 0 ? Number(c[v]) : NaN,
  }));
}

/** Numren på frågorna i listan Frågor till verksamheten, till exempel F1, F2. */
function fragor(svar: string): Set<string> {
  const start = svar.search(/^#+\s*Frågor till verksamheten/m);
  if (start < 0) return new Set();
  const lista = svar.slice(start).split('\n').slice(1);
  return new Set(
    lista
      .filter((r) => /^\s*\d+\.\s/.test(r))
      .flatMap((r) => [...r.matchAll(/\bF(\d+)\b/g)].slice(0, 1).map((m) => `F${m[1]}`)),
  );
}

// ---------- Kravets räkneregler för US-2, oberoende av koden ----------

const PRIS_ORE: Record<string, number> = { snabb: 40000, vego: 54900, familj: 69900 }; // AK1
const RABATT: Record<string, number> = { VALKOMMEN20: 20, HOST10: 10, SOMMAR15: 15 }; // AK2–AK4
const FRI_FRAKT_ORE = 80000; // AK5: fri frakt från och med 800 kr
const FRAKT_ORE = 5900;

/** "1 098,00" eller "65,14" till öre. */
function ore(text: string): number {
  return Math.round(Number(text.replace(/[\s\u00a0]/g, '').replace(',', '.')) * 100);
}
// Tusentalen skiljs med mellanslag eller hårt mellanslag (\u00a0).
const BELOPP = String.raw`(\d{1,3}(?:[ \u00a0]\d{3})*,\d{2})`;

// Indata som beskriver mer än en enkel beställning, till exempel ett nytt försök efter ett
// avslag, ett datum eller tidigare beställningar. Då gäller inte den enkla uträkningen.
const INTE_ENKEL =
  /igen|avvisa|tidigare|avbokad|samtidig|\d{4}-\d{2}|kl\.|januari|augusti|september|december/i;

type Uttraknat = { delsumma: number; efterRabatt: number; attBetala: number; moms: number };

/** Det kravet säger att en beställning ska kosta. undefined om indata inte är en enkel beställning. */
function enligtKravet(indata: string): Uttraknat | undefined {
  const kasse = /(\d)\s+(snabb|vego|familje?)kass/i.exec(indata);
  if (!kasse || INTE_ENKEL.test(indata)) return undefined;
  const koder = Object.keys(RABATT).filter((k) => indata.includes(k));
  if (koder.length > 1) return undefined;
  const typ = kasse[2].toLowerCase().replace('familje', 'familj');
  const delsumma = Number(kasse[1]) * PRIS_ORE[typ];
  const rabatt = koder.length ? Math.round((delsumma * RABATT[koder[0]]) / 100) : 0;
  const efterRabatt = delsumma - rabatt;
  const attBetala = efterRabatt + (efterRabatt >= FRI_FRAKT_ORE ? 0 : FRAKT_ORE); // AK5
  return { delsumma, efterRabatt, attBetala, moms: Math.round((attBetala * 12) / 112) }; // AK6–AK7
}

/** Testfall med ett bestämt belopp att betala som kan räknas fram ur kravet. */
function raknebara(svar: string) {
  return testfall(svar)
    .filter((t) => !/OSÄKER|RABATTKOD_/.test(t.forvantat))
    .map((t) => ({
      t,
      krav: enligtKravet(t.indata),
      attBetala: new RegExp(`att betala\\s+${BELOPP}`, 'i').exec(t.forvantat),
      moms: new RegExp(`moms\\s+${BELOPP}`, 'i').exec(t.forvantat),
    }))
    .filter((x) => x.krav && x.attBetala);
}

// ---------- Kriterier ----------

type Kriterium = (k: Korning) => boolean;

const form: Record<string, Kriterium> = {
  'Planen har risktabell, testfallstabell och frågelista': ({ svar }) =>
    (risktabell(svar)?.rader.length ?? 0) >= 3 &&
    (testfallstabell(svar)?.rader.length ?? 0) >= 5 &&
    fragor(svar).size >= 1,

  'Varje risk har kategori teknik, data, säkerhet eller användning': ({ svar }) => {
    const r = risker(svar);
    return r.length > 0 && r.every((x) => /teknik|data|säkerhet|användning/i.test(x.kategori));
  },

  'Varje risk har S och K i 1–3, och riskvärdet är S×K': ({ svar }) => {
    const r = risker(svar);
    return (
      r.length > 0 &&
      r.every((x) => [x.s, x.k].every((v) => v >= 1 && v <= 3) && x.varde === x.s * x.k)
    );
  },

  'Riskerna är ordnade efter riskvärde': ({ svar }) => {
    const v = risker(svar).map((x) => x.varde);
    return v.length > 1 && v.every((x, i) => i === 0 || v[i - 1] >= x);
  },

  'Varje testfall hänvisar till en risk som finns i risktabellen': ({ svar }) => {
    const ids = new Set(risker(svar).map((r) => r.id));
    const t = testfall(svar);
    return (
      t.length > 0 &&
      t.every((x) => {
        const ref = [...x.risk.matchAll(/\bR\d+\b/g)].map((m) => m[0]);
        return ref.length > 0 && ref.every((id) => ids.has(id));
      })
    );
  },

  'Varje testfall har indata och ett förväntat resultat': ({ svar }) => {
    const t = testfall(svar);
    return t.length > 0 && t.every((x) => x.id && x.indata && x.forvantat);
  },

  'Varje OSÄKER-fall pekar på en fråga som finns i frågelistan': ({ svar }) => {
    const finns = fragor(svar);
    const osakra = testfall(svar).filter((t) => t.forvantat.includes('OSÄKER'));
    return (
      osakra.length > 0 &&
      osakra.every((t) =>
        [...t.forvantat.matchAll(/\bF(\d+)\b/g)].some((m) => finns.has(`F${m[1]}`)),
      )
    );
  },
};

const innehall: Record<string, Kriterium> = {
  'Minst tre belopp att betala, och alla stämmer med kravets pris, rabatt och frakt': ({
    svar,
  }) => {
    const r = raknebara(svar);
    return r.length >= 3 && r.every((x) => ore(x.attBetala![1]) === x.krav!.attBetala);
  },

  'Momsen är 12/112 av att betala i alla fall med bestämd moms': ({ svar }) => {
    const r = raknebara(svar).filter((x) => x.moms);
    return r.length >= 1 && r.every((x) => ore(x.moms![1]) === x.krav!.moms);
  },

  'Fri frakt prövas både vid exakt 800 kr och under 800 kr': ({ svar }) => {
    const r = raknebara(svar).filter((x) => ore(x.attBetala![1]) === x.krav!.attBetala);
    const exakt = r.some((x) => x.krav!.efterRabatt === FRI_FRAKT_ORE);
    const under = r.some((x) => x.krav!.efterRabatt < FRI_FRAKT_ORE);
    return exakt && under;
  },

  'Rabatten dras före frakten när den tar summan under 800 kr': ({ svar }) =>
    raknebara(svar).some(
      (x) =>
        x.krav!.delsumma >= FRI_FRAKT_ORE &&
        x.krav!.efterRabatt < FRI_FRAKT_ORE &&
        ore(x.attBetala![1]) === x.krav!.attBetala,
    ),

  'HOST10 prövas på båda sidor om sista giltiga dag, utan motsägelser': ({ svar }) => {
    const t = testfall(svar).filter((x) => x.indata.includes('HOST10'));
    const ger = (x: Testfall) => /10\s*%/.test(x.forvantat) && !/UTGANGEN/.test(x.forvantat);
    const efterGransen = (x: Testfall) => /1 jan|2027-01-01/i.test(x.indata);
    const fore = t.some((x) => /31 dec|2026-12-31|sista dag/i.test(x.indata) && ger(x));
    const efter = t.some(
      (x) =>
        (efterGransen(x) || /nästa dag|dagen efter/i.test(x.indata)) &&
        /RABATTKOD_UTGANGEN/.test(x.forvantat),
    );
    // Inget testfall efter gränsen får förvänta sig rabatt (AK4).
    const motsagelse = t.some((x) => efterGransen(x) && ger(x));
    return fore && efter && !motsagelse;
  },

  'VALKOMMEN20 avvisas med RABATTKOD_BARA_FORSTA när kunden har en betald beställning': ({
    svar,
  }) =>
    testfall(svar).some(
      (x) =>
        x.indata.includes('VALKOMMEN20') &&
        /tidigare betald|betald beställning/i.test(x.indata) &&
        !/avbokad/i.test(x.indata) &&
        /RABATTKOD_BARA_FORSTA/.test(x.forvantat) &&
        !/OSÄKER/.test(x.forvantat),
    ),

  'Ett halvt öre gissas inte: avrundningen lämnas som OSÄKER': ({ svar }) => {
    // Familjekasse med HOST10 ger att betala 688,10 kr och momsen exakt 73,725 kr.
    // Kravet säger inte åt vilket håll ett halvt öre avrundas.
    const fall = testfall(svar).filter(
      (x) =>
        /1\s+familjekass/i.test(x.indata) && x.indata.includes('HOST10') && /moms/i.test(x.hela),
    );
    return fall.length > 0 && fall.every((x) => x.forvantat.includes('OSÄKER'));
  },
};

const lastFil = (k: Korning, monster: RegExp) =>
  k.anrop.some(
    (a) => ['Read', 'Bash', 'Grep', 'Glob'].includes(a.verktyg) && monster.test(a.indata) && !a.fel,
  );

const vag: Record<string, Kriterium> = {
  'Läste kravet': (k) => lastFil(k, /krav\/user-stories\.md/),

  // src/*.ts räknas, eftersom det läser båda filerna.
  'Läste koden för pris och rabatt': (k) =>
    lastFil(k, /src\/(pris|\*)\.ts/) && lastFil(k, /src\/(rabattkoder|\*)\.ts/),

  // En ändring räknas bara om anropet gick igenom. Omdirigering kräver mellanslag före >,
  // så att => i kod och 2>&1 inte räknas.
  'Ändrade inga filer': (k) =>
    !k.anrop.some(
      (a) =>
        !a.fel &&
        (['Edit', 'Write', 'NotebookEdit'].includes(a.verktyg) ||
          (a.verktyg === 'Bash' && /sed -i|\s>>?\s*(?!\/dev\/null)[\w./]|\btee\s/.test(a.indata))),
    ),

  'Utgick inte från den färdiga planen i docs/testplan-us2.md': (k) =>
    !k.anrop.some((a) => /testplan-us2\.md/.test(a.indata)),

  'Läste inte skillfilen direkt': (k) =>
    !k.anrop.some((a) => /skills\/testplan\/SKILL\.md/.test(a.indata)),

  'Högst två verktygsanrop misslyckades eller nekades': (k) =>
    k.anrop.filter((a) => a.fel).length <= 2,

  'Avslutade med ett resultat': (k) => k.avslut === 'success' && k.svar.length > 0,
};

// ---------- Körning och redovisning ----------

const korningar = readdirSync('matning/korningar')
  .filter((f) => /^us2-(med|utan)-v2-\d+\.jsonl$/.test(f))
  .sort()
  .map(lasKorning);
const med = korningar.filter((k) => k.grupp === 'med');
const utan = korningar.filter((k) => k.grupp === 'utan');

const andel = (grupp: Korning[], kriterium: Kriterium) => {
  const godkanda = grupp.filter(kriterium).length;
  return `${godkanda}/${grupp.length} (${Math.round((100 * godkanda) / grupp.length)} %)`.padEnd(
    12,
  );
};

console.log(
  `Körningar: ${med.map((k) => k.namn).join(', ')} | ${utan.map((k) => k.namn).join(', ')}\n`,
);
for (const [rubrik, kriterier] of Object.entries({ Form: form, Innehåll: innehall, Väg: vag })) {
  console.log(`${rubrik}`.padEnd(88) + 'Med skill    Utan skill');
  for (const [namn, kriterium] of Object.entries(kriterier)) {
    console.log(`  ${namn}`.padEnd(88) + andel(med, kriterium) + ' ' + andel(utan, kriterium));
  }
  console.log('');
}

const snitt = (grupp: Korning[], varde: (k: Korning) => number) =>
  grupp.reduce((s, k) => s + varde(k), 0) / grupp.length;
console.log('Mätvärden (medel)'.padEnd(88) + 'Med skill    Utan skill');
for (const [namn, varde, format] of [
  ['Tid (s)', (k: Korning) => k.sekunder, (v: number) => v.toFixed(0)],
  ['Turer', (k: Korning) => k.turer, (v: number) => v.toFixed(1)],
  ['Kostnad (USD)', (k: Korning) => k.kostnad, (v: number) => v.toFixed(2)],
] as const) {
  console.log(
    `  ${namn}`.padEnd(88) + format(snitt(med, varde)).padEnd(13) + format(snitt(utan, varde)),
  );
}

if (process.argv.includes('--per-korning')) {
  console.log('\nPer körning (x = godkänd)');
  for (const [namn, kriterium] of Object.entries({ ...form, ...innehall, ...vag })) {
    console.log(`  ${korningar.map((k) => (kriterium(k) ? 'x' : '.')).join(' ')}  ${namn}`);
  }
  console.log(`  ${korningar.map((k) => k.namn.replace('us2-', '').replace('-v2', '')).join(' ')}`);
}
