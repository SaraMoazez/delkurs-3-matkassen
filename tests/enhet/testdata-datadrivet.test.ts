import { beforeAll, describe, expect, test } from 'vitest';

import { Bestallningar } from '../../src/bestallningar';
import { Fel } from '../../src/fel';
import { etikett, Kundregister } from '../../src/kunder';
import {
  generera,
  MINSTA_KANTFALLSANDEL,
  STANDARDFRO,
} from '../../verktyg/testdata/generator';
import { KANTFALL, type Kantfallstyp } from '../../verktyg/testdata/kantfall';

// Datadrivet test: datan skapas här i minnet med ett fast seed. Inget läses från
// testdata/ eller prod-utdrag/.
//
// Facit kommer ur kraven i krav/user-stories.md, inte ur koden:
const PRIS_ORE = { snabb: 40000, vego: 54900, familj: 69900 } as const; // US-2, pristabellen
const RABATTPROCENT: Record<string, number> = { VALKOMMEN20: 20, HOST10: 10 }; // US-2 AK3, AK4
const FRAKT_ORE = 5900; // US-2 AK5
const FRI_FRAKT_FRAN_ORE = 80000; // US-2 AK5

const data = generera({ seed: STANDARDFRO, antalKunder: 200 });

function felkod(gor: () => unknown): string | undefined {
  try {
    gor();
    return undefined;
  } catch (fel) {
    return fel instanceof Fel ? fel.kod : `oväntat ${String(fel)}`;
  }
}

describe(`genererad testdata (seed ${STANDARDFRO})`, () => {
  test('samma seed ger samma data', () => {
    expect(generera({ seed: STANDARDFRO, antalKunder: 200 })).toEqual(data);
  });

  test('minst 5 % av posterna är kantfall, alla typer finns och minst två är egna', () => {
    const poster = [...data.kunder, ...data.bestallningar];
    const typer = poster.flatMap((p) => (p.kantfall ? [p.kantfall] : []));
    expect(typer.length / poster.length).toBeGreaterThanOrEqual(MINSTA_KANTFALLSANDEL);
    expect(new Set(typer)).toEqual(new Set(Object.keys(KANTFALL) as Kantfallstyp[]));
    expect(new Set(typer.filter((t) => KANTFALL[t].egen)).size).toBeGreaterThanOrEqual(2);
  });

  test('varje beställning hör till en genererad kund som går att registrera', () => {
    const giltiga = new Set(
      data.kunder.filter((k) => k.forvantat.ok).map((k) => k.epost.trim().toLowerCase()),
    );
    for (const b of data.bestallningar) expect(giltiga).toContain(b.kundEpost);
  });
});

describe('registrering och etikett för varje genererad kund', () => {
  const register = new Kundregister();

  for (const kund of data.kunder) {
    test(`kund ${kund.nr} (${kund.kantfall ?? 'normal'}): "${kund.namn}"`, () => {
      if (!kund.forvantat.ok) {
        // US-3 AK3 (UTANFOR_LEVERANSOMRADE) och AK4 (EPOST_FINNS)
        expect(felkod(() => register.registrera(kund))).toBe(kund.forvantat.fel);
        return;
      }
      const registrerad = register.registrera(kund);

      if (kund.facit) {
        // US-3 AK6: förnamnets initial, efternamnet med stora bokstäver och postnumret.
        // Antagande: kända titlar och suffix ("Dr.", "Jr.", "II") ignoreras.
        const { fornamn, efternamn } = kund.facit;
        expect(etikett(registrerad)).toBe(
          `${fornamn[0].toUpperCase()}. ${efternamn.toUpperCase()}, ${kund.postnummer}`,
        );
      } else {
        // US3-T28: formatet för ett namn med ett ord är OSÄKER (SF29),
        // men etiketten får inte krascha.
        expect(() => etikett(registrerad)).not.toThrow();
      }
    });
  }
});

describe('beställningar för de genererade kunderna', () => {
  const register = new Kundregister();
  let nastaReferens = 1;
  const betaltjanst = {
    debitera: async () => ({ referens: `bet-${nastaReferens++}` }),
    aterbetala: async () => {},
  };
  const aviserare = { skicka: async () => {} };
  const bestallningar = new Bestallningar(register, betaltjanst, aviserare);
  const nu = new Date(data.nu);
  const kundId = new Map<string, string>();
  const betaldaPerVecka = new Map<string, number>();

  beforeAll(() => {
    for (const kund of data.kunder) {
      if (kund.forvantat.ok) kundId.set(kund.epost.trim().toLowerCase(), register.registrera(kund).id);
    }
  });

  data.bestallningar.forEach((b, i) => {
    const kod = b.rabattkod ? ` med ${b.rabattkod}` : '';
    test(`beställning ${i} (${b.kantfall ?? 'normal'}): ${b.antal} ${b.kasse}${kod}`, async () => {
      const svar = bestallningar.lagg(
        { kundId: kundId.get(b.kundEpost)!, kasse: b.kasse, antal: b.antal, vecka: b.vecka, rabattkod: b.rabattkod },
        nu,
      );
      if (!b.forvantat.ok) {
        // US-1 AK2 (OGILTIGT_ANTAL) och US-2 AK3 (RABATTKOD_BARA_FORSTA)
        await expect(svar).rejects.toMatchObject({ kod: b.forvantat.fel });
        return;
      }
      const bestallning = await svar;

      const delsumma = PRIS_ORE[b.kasse] * b.antal; // US-2 AK1
      const rabatt = Math.round((delsumma * (RABATTPROCENT[b.rabattkod ?? ''] ?? 0)) / 100); // AK2, AK7
      const frakt = delsumma - rabatt >= FRI_FRAKT_FRAN_ORE ? 0 : FRAKT_ORE; // AK5: efter rabatt
      expect(bestallning).toMatchObject({
        delsummaOre: delsumma,
        rabattOre: rabatt,
        fraktOre: frakt,
        attBetalaOre: delsumma - rabatt + frakt,
        status: 'BETALD',
      });
      // AK6, AK7: momsdelen av ett pris inklusive 12 % moms, avrundad till närmaste öre
      expect(Math.abs(bestallning.momsOre - (bestallning.attBetalaOre * 12) / 112)).toBeLessThanOrEqual(0.5);

      betaldaPerVecka.set(b.vecka, (betaldaPerVecka.get(b.vecka) ?? 0) + 1);
    });
  });

  test('plocklistan för varje vecka innehåller exakt de betalda beställningarna', () => {
    for (const [vecka, antal] of betaldaPerVecka) {
      expect(bestallningar.plocklista(vecka)).toHaveLength(antal);
    }
  });
});
