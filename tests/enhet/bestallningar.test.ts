import { describe, expect, test, vi } from 'vitest';

import { Bestallningar } from '../../src/bestallningar';
import { Kundregister } from '../../src/kunder';

// Onsdag 4 november 2026. Vecka 46 går fortfarande att beställa till.
const nu = new Date('2026-11-04T10:00:00Z');

describe('beställningar', () => {
  test('kunden debiteras när beställningen läggs', async () => {
    const kunder = new Kundregister();
    const kund = kunder.registrera({
      namn: 'Anna Svensson',
      epost: 'anna@example.com',
      postnummer: '11455',
    });
    const betaltjanst = {
      debitera: vi.fn().mockResolvedValue({ referens: 'bet-1' }),
      aterbetala: vi.fn(),
    };
    const aviserare = { skicka: vi.fn().mockResolvedValue(undefined) };
    const bestallningar = new Bestallningar(kunder, betaltjanst, aviserare);

    const bestallning = await bestallningar.lagg(
      { kundId: kund.id, kasse: 'vego', antal: 1, vecka: '2026-W46' },
      nu,
    );

    // En vegokasse kostar 549 kr. Det är under 800 kr, så frakten är 59 kr (US-2 AK5): 608,00 kr.
    expect(betaltjanst.debitera).toHaveBeenCalledOnce();
    expect(betaltjanst.debitera).toHaveBeenCalledWith(kund.id, 60800);
    expect(bestallning.status).toBe('BETALD');
    expect(bestallning.betalningsreferens).toBe('bet-1');
  });
});
