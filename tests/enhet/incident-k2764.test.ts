import { describe, expect, test, vi } from 'vitest';

import { Bestallningar } from '../../src/bestallningar';
import { Kundregister } from '../../src/kunder';

// Återskapar det som hände kunden k-2764 natten mot måndag 9 november 2026.
// Ur loggarna i incident/ (korrelationsId req-f83605):
//   23:00:00.480Z  order     plocklista_skapad för 2026-W46, 44 beställningar   (order.jsonl:122)
//   23:11:09.000Z  api       POST /bestallningar, k-2764
//   23:11:09.524Z  betalning debitering_klar 45900 öre, bet-30599
//   23:11:09.527Z  order     bestallning_skapad b-7460, 2026-W46, snabb × 1
//   23:11:11.012Z  avisering "Din kasse levereras tisdag vecka 46."
// 23:11:09Z är måndag 00.11 svensk vintertid (UTC+1). Bryttiden är söndag 23.59 svensk
// tid (US-1 AK3), så beställningen skulle ha avvisats med BRYTTID_PASSERAD (409).

const PLOCKLISTAN_SKAPAS = new Date('2026-11-08T23:00:00.480Z');
const K2764_BESTALLER = new Date('2026-11-08T23:11:09.000Z');

describe('incident 2026-W46: kunden k-2764 (req-f83605)', () => {
  test('en snabbkasse till W46 kl. 00.11 svensk tid avvisas och kunden debiteras inte', async () => {
    const kunder = new Kundregister();
    const betaltjanst = {
      debitera: vi.fn().mockResolvedValue({ referens: 'bet-30599' }),
      aterbetala: vi.fn(),
    };
    const aviserare = { skicka: vi.fn().mockResolvedValue(undefined) };
    const bestallningar = new Bestallningar(kunder, betaltjanst, aviserare);
    const kund = kunder.registrera({
      namn: 'Kund 2764',
      epost: 'k2764@example.com',
      postnummer: '11455',
    });

    // Köket har redan fått plocklistan för W46.
    const plocklistan = bestallningar.plocklista('2026-W46').map((b) => b.id);
    expect(K2764_BESTALLER.getTime()).toBeGreaterThan(PLOCKLISTAN_SKAPAS.getTime());

    const forsok = bestallningar.lagg(
      { kundId: kund.id, kasse: 'snabb', antal: 1, vecka: '2026-W46' },
      K2764_BESTALLER,
    );

    await expect(forsok).rejects.toMatchObject({ kod: 'BRYTTID_PASSERAD', status: 409 });
    expect(betaltjanst.debitera).not.toHaveBeenCalled();
    expect(aviserare.skicka).not.toHaveBeenCalled();
    expect(bestallningar.forKund(kund.id)).toEqual([]);
    expect(bestallningar.plocklista('2026-W46').map((b) => b.id)).toEqual(plocklistan);
  });
});
