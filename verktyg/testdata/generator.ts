// Generator för syntetisk testdata till Matkassen: kunder och deras beställningar.
//
// - Bara syntetiska data. Inget härleds ur prod-utdrag/ (se docs/dataskydd.md).
// - Reproducerbar: samma seed och samma Faker-version (låst i package-lock.json)
//   ger samma data.
// - Fördelningarna nedan är antaganden om en rimlig kundbas, inte uppmätta värden.
// - Relation: varje beställning hör till en genererad kund (kundEpost), och reglerna
//   för VALKOMMEN20 beror på kundens tidigare beställningar.
// - Kantfall: minst 5 % av posterna (se kantfall.ts för källorna).
//
// Varje post har ett facit (`forvantat`, och `facit` för etiketten) som kommer ur
// kraven i krav/user-stories.md, inte ur koden.

import { fakerSV } from '@faker-js/faker';

import type { Kantfallstyp } from './kantfall';

export const STANDARDFRO = 20261216;
export const MINSTA_KANTFALLSANDEL = 0.05;
export const STORSTA_KANTFALLSANDEL = 0.5;

/** Tidpunkten som beställningarna görs vid: onsdag 4 november 2026, före bryttiden för W46–W48. */
export const NU = '2026-11-04T10:00:00Z';
const VECKOR = ['2026-W46', '2026-W47', '2026-W48'];

const ALLERGIER = ['nötter', 'gluten', 'laktos', 'skaldjur', 'ägg', 'selleri'];

type Vikt<T> = { weight: number; value: T };

/**
 * Målfördelningarna (vikter i procent). De är antaganden om en rimlig kundbas,
 * inte uppmätta värden. CLI:t (npm run testdata) jämför dem med utfallet.
 */
export const FORDELNINGAR = {
  allergierPerKund: [
    { weight: 75, value: 0 },
    { weight: 20, value: 1 },
    { weight: 5, value: 2 },
  ] as Vikt<number>[],
  bestallningarPerKund: [
    { weight: 20, value: 0 },
    { weight: 45, value: 1 },
    { weight: 25, value: 2 },
    { weight: 7, value: 3 },
    { weight: 3, value: 4 },
  ] as Vikt<number>[],
  kasse: [
    { weight: 30, value: 'snabb' },
    { weight: 30, value: 'vego' },
    { weight: 40, value: 'familj' },
  ] as Vikt<Kassetyp>[],
  antalKassar: [
    { weight: 60, value: 1 },
    { weight: 30, value: 2 },
    { weight: 10, value: 3 },
  ] as Vikt<number>[],
  rabattkodForstaBestallningen: [
    { weight: 80, value: undefined },
    { weight: 10, value: 'VALKOMMEN20' },
    { weight: 10, value: 'HOST10' },
  ] as Vikt<string | undefined>[],
  rabattkodSenareBestallning: [
    { weight: 90, value: undefined },
    { weight: 10, value: 'HOST10' },
  ] as Vikt<string | undefined>[],
};

export type Kassetyp = 'snabb' | 'vego' | 'familj';
export type Forvantat = { ok: true } | { ok: false; fel: string };

export type GenKund = {
  nr: number;
  namn: string;
  epost: string;
  postnummer: string;
  allergier: string[];
  /**
   * Facit för etiketten (US-3 AK6). `null` när formatet är OSÄKER (SF29),
   * till exempel för namn med ett enda ord.
   */
  facit: { fornamn: string; efternamn: string } | null;
  forvantat: Forvantat;
  kantfall?: Kantfallstyp;
};

export type GenBestallning = {
  /** Relationen till kunden: kundens e-postadress, normaliserad som registret gör. */
  kundEpost: string;
  kasse: Kassetyp;
  antal: number;
  vecka: string;
  rabattkod?: string;
  forvantat: Forvantat;
  kantfall?: Kantfallstyp;
};

export type Testdata = {
  seed: number;
  nu: string;
  kunder: GenKund[];
  bestallningar: GenBestallning[];
};

export type Alternativ = {
  seed?: number;
  antalKunder?: number;
  /** Andel kantfall bland kunderna och bland beställningarna. Mellan 0,05 och 0,5. */
  kantfallsandel?: number;
};

const OK: Forvantat = { ok: true };

/**
 * Ett namn utan blanksteg. fakerSV ger ibland dubbla efternamn ("Larsson Mattsson").
 * Vilket efternamn som ska stå på etiketten är OSÄKER (SF29), så de poster vars
 * etikett kontrolleras får bara namn med ett ord.
 */
function ettOrd(skapa: () => string): string {
  for (let forsok = 0; forsok < 100; forsok++) {
    const namn = skapa();
    if (!/\s/.test(namn)) return namn;
  }
  throw new Error('fakerSV gav bara namn med blanksteg');
}

function normalKund(nr: number): GenKund {
  const fornamn = ettOrd(() => fakerSV.person.firstName());
  const efternamn = ettOrd(() => fakerSV.person.lastName());
  const anvandare = fakerSV.internet
    .username({ firstName: fornamn, lastName: efternamn })
    .toLowerCase();
  const antalAllergier = fakerSV.helpers.weightedArrayElement(FORDELNINGAR.allergierPerKund);
  return {
    nr,
    namn: `${fornamn} ${efternamn}`,
    // example.com är reserverad för exempel (RFC 2606), så ingen riktig adress används.
    // Numret gör adressen unik.
    epost: `${anvandare}.${nr}@example.com`,
    // Leveransområdet är postnummer som börjar på 10–19 (US-3 AK3).
    postnummer: String(fakerSV.number.int({ min: 10000, max: 19999 })),
    allergier: fakerSV.helpers.arrayElements(ALLERGIER, antalAllergier),
    facit: { fornamn, efternamn },
    forvantat: OK,
  };
}

const KUNDKANTFALL: Kantfallstyp[] = [
  'titel-i-namn',
  'suffix-i-namn',
  'epost-dubblett-versaler',
  'postnummer-grans',
  'namn-ett-ord',
];
const BESTALLNINGSKANTFALL: Kantfallstyp[] = [
  'rabatt-under-fri-frakt',
  'valkommen20-igen',
  'antal-utanfor-grans',
];
const GRANSPOSTNUMMER = ['09999', '10000', '19999', '20000'];

function gorTillKantfall(kund: GenKund, typ: Kantfallstyp, tidigare: GenKund[], varv: number): void {
  kund.kantfall = typ;
  const facit = kund.facit!;
  switch (typ) {
    case 'titel-i-namn':
      kund.namn = `${fakerSV.person.prefix()} ${facit.fornamn} ${facit.efternamn}`;
      break;
    case 'suffix-i-namn':
      kund.namn = `${facit.fornamn} ${facit.efternamn} ${fakerSV.person.suffix()}`;
      break;
    case 'epost-dubblett-versaler': {
      const forlaga = fakerSV.helpers.arrayElement(
        tidigare.filter((k) => k.forvantat.ok && k.kantfall === undefined),
      );
      kund.epost = `  ${forlaga.epost.toUpperCase()} `;
      kund.forvantat = { ok: false, fel: 'EPOST_FINNS' };
      break;
    }
    case 'postnummer-grans': {
      const postnummer = GRANSPOSTNUMMER[varv % GRANSPOSTNUMMER.length];
      kund.postnummer = postnummer;
      const inom = postnummer === '10000' || postnummer === '19999';
      kund.forvantat = inom ? OK : { ok: false, fel: 'UTANFOR_LEVERANSOMRADE' };
      break;
    }
    case 'namn-ett-ord':
      kund.namn = facit.fornamn;
      kund.facit = null;
      break;
    default:
      throw new Error(`${typ} är inget kundkantfall`);
  }
}

function normalBestallning(kund: GenKund, forsta: boolean): GenBestallning {
  const rabattkod = fakerSV.helpers.weightedArrayElement(
    forsta ? FORDELNINGAR.rabattkodForstaBestallningen : FORDELNINGAR.rabattkodSenareBestallning,
  );
  return {
    kundEpost: kund.epost.trim().toLowerCase(),
    kasse: fakerSV.helpers.weightedArrayElement(FORDELNINGAR.kasse),
    antal: fakerSV.helpers.weightedArrayElement(FORDELNINGAR.antalKassar),
    vecka: fakerSV.helpers.arrayElement(VECKOR),
    ...(rabattkod ? { rabattkod } : {}),
    forvantat: OK,
  };
}

function bestallningskantfall(
  typ: Kantfallstyp,
  giltiga: GenKund[],
  antalPerKund: Map<GenKund, number>,
): GenBestallning | undefined {
  if (typ === 'rabatt-under-fri-frakt') {
    // Kräver en kund utan tidigare beställning, annars avvisas VALKOMMEN20.
    const utan = giltiga.filter((k) => antalPerKund.get(k) === 0);
    if (utan.length === 0) return undefined;
    const kund = fakerSV.helpers.arrayElement(utan);
    antalPerKund.set(kund, 1);
    return {
      kundEpost: kund.epost,
      kasse: 'snabb',
      antal: 2,
      vecka: fakerSV.helpers.arrayElement(VECKOR),
      rabattkod: 'VALKOMMEN20',
      forvantat: OK,
      kantfall: typ,
    };
  }
  if (typ === 'valkommen20-igen') {
    const med = giltiga.filter((k) => (antalPerKund.get(k) ?? 0) > 0);
    if (med.length === 0) return undefined;
    const kund = fakerSV.helpers.arrayElement(med);
    return {
      ...normalBestallning(kund, false),
      rabattkod: 'VALKOMMEN20',
      forvantat: { ok: false, fel: 'RABATTKOD_BARA_FORSTA' },
      kantfall: typ,
    };
  }
  const kund = fakerSV.helpers.arrayElement(giltiga);
  return {
    ...normalBestallning(kund, false),
    antal: fakerSV.helpers.arrayElement([0, 4]),
    forvantat: { ok: false, fel: 'OGILTIGT_ANTAL' },
    kantfall: typ,
  };
}

/** Skapar kunder och beställningar. Samma alternativ ger alltid samma data. */
export function generera(alternativ: Alternativ = {}): Testdata {
  const seed = alternativ.seed ?? STANDARDFRO;
  const antalKunder = alternativ.antalKunder ?? 200;
  const andel = alternativ.kantfallsandel ?? 0.1;
  if (!(andel >= MINSTA_KANTFALLSANDEL && andel <= STORSTA_KANTFALLSANDEL)) {
    throw new Error(
      `kantfallsandelen ska vara mellan ${MINSTA_KANTFALLSANDEL} och ${STORSTA_KANTFALLSANDEL}`,
    );
  }
  if (antalKunder < 20) throw new Error('minst 20 kunder behövs för att alla kantfall ska få plats');

  fakerSV.seed(seed);

  // 1. Kunder. Kund 0 blir aldrig ett kantfall, så att e-postdubbletten alltid har en förlaga.
  const kunder = Array.from({ length: antalKunder }, (_, nr) => normalKund(nr));
  // Minst en kund per typ, så att alla typer finns även i små datamängder.
  const antalKundkantfall = Math.max(Math.ceil(antalKunder * andel), KUNDKANTFALL.length);
  const kandidater = Array.from({ length: antalKunder - 1 }, (_, i) => i + 1);
  const valda = fakerSV.helpers.arrayElements(kandidater, antalKundkantfall).sort((a, b) => a - b);
  valda.forEach((nr, i) => {
    const typ = KUNDKANTFALL[i % KUNDKANTFALL.length];
    gorTillKantfall(kunder[nr], typ, kunder.slice(0, nr), Math.floor(i / KUNDKANTFALL.length));
  });

  // 2. Beställningar för de kunder som ska kunna registreras (relationen).
  const giltiga = kunder.filter((k) => k.forvantat.ok);
  const bestallningar: GenBestallning[] = [];
  const antalPerKund = new Map<GenKund, number>();
  for (const kund of giltiga) {
    const antal = fakerSV.helpers.weightedArrayElement(FORDELNINGAR.bestallningarPerKund);
    for (let i = 0; i < antal; i++) bestallningar.push(normalBestallning(kund, i === 0));
    antalPerKund.set(kund, antal);
  }

  // 3. Kantfall bland beställningarna. De läggs sist, så att kundens tidigare
  //    beställningar redan finns när reglerna för VALKOMMEN20 prövas.
  //    Antalet k väljs så att k / (n + k) >= andel, där n är antalet normala
  //    beställningar. Annars hamnar andelen av totalen under målet.
  const malAntal = Math.max(
    Math.ceil((andel * bestallningar.length) / (1 - andel)),
    BESTALLNINGSKANTFALL.length,
  );
  let tillagda = 0;
  let forsok = 0;
  while (tillagda < malAntal && forsok < malAntal * BESTALLNINGSKANTFALL.length) {
    const typ = BESTALLNINGSKANTFALL[forsok % BESTALLNINGSKANTFALL.length];
    forsok++;
    const kantfall = bestallningskantfall(typ, giltiga, antalPerKund);
    if (!kantfall) continue; // typen går inte att använda just nu, pröva nästa
    bestallningar.push(kantfall);
    tillagda++;
  }

  return { seed, nu: NU, kunder, bestallningar };
}
