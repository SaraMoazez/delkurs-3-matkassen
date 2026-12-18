import { describe, expect, test, vi } from 'vitest';

import { Bestallningar } from '../../src/bestallningar';
import { Kundregister } from '../../src/kunder';
import { bryttid, kommandeVeckor } from '../../src/leverans';

// Återskapar natten mot måndag 9 november 2026 (incident/README.md).
// Tiderna är tagna ur incident/order.jsonl och api.jsonl och anges i UTC.
// Svensk vintertid är UTC+1, så bryttiden för W46 enligt US-1 AK3 är 2026-11-08T23:00Z.
// I drift låg bryttiden på 2026-11-09T00:00Z. Därför godkändes sju beställningar
// efter att plocklistan hade skickats till köket.

const SISTA_FORE_PLOCKLISTAN = new Date('2026-11-08T22:59:13.858Z'); // b-7457, order rad 120
const PLOCKLISTAN_SKAPAS = new Date('2026-11-08T23:00:00.480Z'); // order rad 122
const DRABBADE = [
  { kundnr: 'k-2118', ts: '2026-11-08T23:03:41.007Z' }, // req-52240d, order rad 125
  { kundnr: 'k-2764', ts: '2026-11-08T23:11:09.000Z' }, // req-f83605
  { kundnr: 'k-2033', ts: '2026-11-08T23:19:52.000Z' }, // req-fc962e
  { kundnr: 'k-2907', ts: '2026-11-08T23:27:30.000Z' }, // req-429882
  { kundnr: 'k-2450', ts: '2026-11-08T23:38:14.000Z' }, // req-9c8d0b
  { kundnr: 'k-2281', ts: '2026-11-08T23:46:03.000Z' }, // req-1e4146
  { kundnr: 'k-2615', ts: '2026-11-08T23:57:48.000Z' }, // req-303a45
];

function uppsattning() {
  const kunder = new Kundregister();
  const betaltjanst = {
    debitera: vi.fn().mockResolvedValue({ referens: 'bet-1' }),
    aterbetala: vi.fn(),
  };
  const aviserare = { skicka: vi.fn().mockResolvedValue(undefined) };
  const bestallningar = new Bestallningar(kunder, betaltjanst, aviserare);
  const nyKund = (n: number) =>
    kunder.registrera({ namn: `Kund ${n}`, epost: `kund${n}@example.com`, postnummer: '11455' });
  return { bestallningar, betaltjanst, nyKund };
}

describe('incident 2026-W46: beställningar efter att plocklistan skapats', () => {
  test('bryttiden för W46 är midnatt svensk tid, 2026-11-08T23:00Z', () => {
    expect(bryttid('2026-W46').toISOString()).toBe('2026-11-08T23:00:00.000Z');
  });

  test('natten spelas upp: plocklistan är komplett och inget debiteras efter den', async () => {
    const { bestallningar, betaltjanst, nyKund } = uppsattning();

    // Sista beställningen före plocklistan ska gå igenom.
    await bestallningar.lagg(
      { kundId: nyKund(0).id, kasse: 'vego', antal: 1, vecka: '2026-W46' },
      SISTA_FORE_PLOCKLISTAN,
    );
    const plocklista = bestallningar.plocklista('2026-W46').map((b) => b.id);
    expect(plocklista).toHaveLength(1);
    betaltjanst.debitera.mockClear();

    // De sju beställningarna från incidenten ska avvisas med BRYTTID_PASSERAD (409).
    for (const [i, drabbad] of DRABBADE.entries()) {
      const forsok = bestallningar.lagg(
        { kundId: nyKund(i + 1).id, kasse: 'vego', antal: 1, vecka: '2026-W46' },
        new Date(drabbad.ts),
      );
      await expect(forsok, `${drabbad.kundnr} ${drabbad.ts}`).rejects.toMatchObject({
        kod: 'BRYTTID_PASSERAD',
        status: 409,
      });
    }

    // Ingen kund får betala för en kasse som inte kommer med på plocklistan.
    expect(betaltjanst.debitera).not.toHaveBeenCalled();
    expect(bestallningar.plocklista('2026-W46').map((b) => b.id)).toEqual(plocklista);
  });

  test('W46 erbjuds inte längre efter att plocklistan skapats', () => {
    // api.jsonl: /leveransveckor erbjöd W46 ända till 23:55Z.
    expect(kommandeVeckor(PLOCKLISTAN_SKAPAS)).not.toContain('2026-W46');
    expect(kommandeVeckor(new Date('2026-11-08T23:55:00Z'))).not.toContain('2026-W46');
  });
});
