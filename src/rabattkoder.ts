import { Fel } from './fel';
import { svenskMidnatt } from './svensktid';

export type Rabattkod = {
  kod: string;
  procent: number;
  /** Koden gäller bara kundens första beställning. */
  baraForstaBestallningen: boolean;
  /** Sista giltiga dag, skrivet som ÅÅÅÅ-MM-DD. Saknas värdet gäller koden tills vidare. */
  giltigTill?: string;
};

export const RABATTKODER: Rabattkod[] = [
  { kod: 'VALKOMMEN20', procent: 20, baraForstaBestallningen: true },
  { kod: 'HOST10', procent: 10, baraForstaBestallningen: false, giltigTill: '2026-12-31' },
  { kod: 'SOMMAR15', procent: 15, baraForstaBestallningen: false, giltigTill: '2026-08-31' },
];

/**
 * Procentsatsen som en rabattkod ger för den här beställningen.
 * Kastar ett fel om koden inte finns, har gått ut eller inte får användas.
 */
export function rabattprocent(
  kod: string | undefined,
  tidigareBestallningar: number,
  nu: Date,
): number {
  if (kod === undefined || kod === '') return 0;

  const rabattkod = RABATTKODER.find((r) => r.kod === kod.trim().toUpperCase());
  if (!rabattkod) throw new Fel('OKAND_RABATTKOD', 400);

  if (rabattkod.giltigTill !== undefined) {
    // Koden gäller till och med sista giltiga dag i svensk tid och går ut vid
    // midnatt mot nästa dag, både vintertid och sommartid.
    const nastaDag = new Date(`${rabattkod.giltigTill}T00:00:00Z`);
    nastaDag.setUTCDate(nastaDag.getUTCDate() + 1);
    if (nu.getTime() >= svenskMidnatt(nastaDag).getTime()) {
      throw new Fel('RABATTKOD_UTGANGEN', 400);
    }
  }
  if (rabattkod.baraForstaBestallningen && tidigareBestallningar > 0) {
    throw new Fel('RABATTKOD_BARA_FORSTA', 400);
  }
  return rabattkod.procent;
}
