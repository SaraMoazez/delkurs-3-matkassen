// Tidsgränser i Matkassen gäller svensk tid (Europe/Stockholm), både vintertid och sommartid.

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
 * Ögonblicket då ett kalenderdygn börjar i svensk tid, alltså kl. 00.00.00.
 * `utcMidnatt` är samma datum kl. 00.00 i UTC.
 */
export function svenskMidnatt(utcMidnatt: Date): Date {
  // Sommartid börjar och slutar kl. 01.00 UTC, aldrig mellan svensk midnatt och
  // UTC-midnatt samma dygn. Därför är tidsskillnaden vid UTC-midnatt densamma som
  // vid svensk midnatt.
  return new Date(utcMidnatt.getTime() - svenskTidsskillnadMs(utcMidnatt));
}
