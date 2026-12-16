import { Fel } from './fel';

// En leveransvecka skrivs som ISO-vecka, till exempel "2026-W46".
// Kassarna levereras på tisdagen i leveransveckan.

const VECKOFORMAT = /^(\d{4})-W(\d{2})$/;

/** Måndagen i en ISO-vecka. */
export function mandagIVecka(vecka: string): Date {
  const traff = VECKOFORMAT.exec(vecka);
  if (!traff) throw new Fel('OGILTIG_VECKA', 400);
  const ar = Number(traff[1]);
  const nummer = Number(traff[2]);
  if (nummer < 1 || nummer > 53) throw new Fel('OGILTIG_VECKA', 400);

  // 4 januari ligger alltid i vecka 1.
  const fjardeJanuari = new Date(Date.UTC(ar, 0, 4));
  const veckodag = fjardeJanuari.getUTCDay() || 7;
  const mandag = new Date(fjardeJanuari);
  mandag.setUTCDate(fjardeJanuari.getUTCDate() - (veckodag - 1) + (nummer - 1) * 7);
  return mandag;
}

/** ISO-veckan som ett datum ligger i. */
export function isoVecka(datum: Date): string {
  const dag = new Date(Date.UTC(datum.getUTCFullYear(), datum.getUTCMonth(), datum.getUTCDate()));
  const veckodag = dag.getUTCDay() || 7;
  // Torsdagen i samma vecka avgör vilket år veckan hör till.
  dag.setUTCDate(dag.getUTCDate() + 4 - veckodag);
  const forstaJanuari = new Date(Date.UTC(dag.getUTCFullYear(), 0, 1));
  const nummer = Math.ceil(((dag.getTime() - forstaJanuari.getTime()) / 86400000 + 1) / 7);
  return `${dag.getUTCFullYear()}-W${String(nummer).padStart(2, '0')}`;
}

const SVENSK_TID = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Europe/Stockholm',
  hourCycle: 'h23',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
});

/** Hur många millisekunder svensk tid ligger före UTC vid ett visst ögonblick. */
function svenskTidsskillnadMs(ogonblick: Date): number {
  const delar = SVENSK_TID.formatToParts(ogonblick);
  const del = (typ: string) => Number(delar.find((d) => d.type === typ)?.value);
  const somUtc = Date.UTC(
    del('year'),
    del('month') - 1,
    del('day'),
    del('hour'),
    del('minute'),
    del('second'),
  );
  return somUtc - Math.floor(ogonblick.getTime() / 1000) * 1000;
}

/**
 * Bryttiden för en leveransvecka: sista stund att beställa eller avboka.
 * Efter bryttiden skapas plocklistan och köket börjar packa.
 * Bryttiden räknas i svensk tid: söndagen veckan före tar slut vid midnatt
 * mot måndagen i leveransveckan, både vintertid och sommartid.
 */
export function bryttid(vecka: string): Date {
  const mandagUtc = mandagIVecka(vecka);
  // Sommartid börjar och slutar natten mot en söndag, aldrig vid midnatt mot en
  // måndag, så tidsskillnaden vid måndagens midnatt i UTC är densamma som vid svensk midnatt.
  return new Date(mandagUtc.getTime() - svenskTidsskillnadMs(mandagUtc));
}

export function arForeBryttid(nu: Date, vecka: string): boolean {
  return nu.getTime() < bryttid(vecka).getTime();
}

/** De närmaste leveransveckorna som fortfarande går att beställa till. */
export function kommandeVeckor(nu: Date, antal = 3): string[] {
  const veckor: string[] = [];
  const dag = new Date(nu);
  while (veckor.length < antal) {
    const vecka = isoVecka(dag);
    if (arForeBryttid(nu, vecka) && !veckor.includes(vecka)) {
      veckor.push(vecka);
    }
    dag.setUTCDate(dag.getUTCDate() + 7);
  }
  return veckor;
}
