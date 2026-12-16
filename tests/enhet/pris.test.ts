import { describe, expect, test } from 'vitest';

import { delsumma, frakt, hittaKasse, rabatt, summera } from '../../src/pris';

const snabb = hittaKasse('snabb');
const vego = hittaKasse('vego');
const familj = hittaKasse('familj');

// De förväntade beloppen nedan är räknade för hand ur US-2, inte med koden:
// priserna är inklusive 12 % moms, så momsdelen av ett belopp är belopp × 12 / 112,
// avrundat till närmaste öre (AK6, AK7). Frakten är 59 kr under 800 kr, annars 0 kr (AK5).

describe('pris', () => {
  test('två vegokassar kostar 1 098 kr', () => {
    expect(delsumma(vego, 2)).toBe(109800);
  });

  test('noll kassar går inte att beställa', () => {
    expect(() => delsumma(vego, 0)).toThrow('OGILTIGT_ANTAL');
  });

  test('20 procent rabatt på en vegokasse är 109,80 kr', () => {
    expect(rabatt(54900, 20)).toBe(10980);
  });

  test('US2-T9: av 608,00 kr för en vegokasse med frakt är 65,14 kr moms', () => {
    // 549 + 59 = 608,00 kr. 60800 × 12 / 112 = 6514,29 öre, avrundat 6514.
    expect(summera(vego, 1, 0)).toMatchObject({ attBetalaOre: 60800, momsOre: 6514 });
  });

  test('US2-T10: två snabbkassar kostar 800,00 kr, varav 85,71 kr moms', () => {
    // 2 × 400 = 800 kr, fri frakt. 80000 × 12 / 112 = 8571,43 öre, avrundat 8571.
    expect(summera(snabb, 2, 0)).toMatchObject({ attBetalaOre: 80000, momsOre: 8571 });
  });

  test('US2-T11: en vegokasse med VALKOMMEN20 ger rätt belopp på kvittot', () => {
    // Rabatt 20 % av 549 kr = 109,80 kr. 549 − 109,80 = 439,20 kr, alltså under 800 kr,
    // så frakten är 59 kr. Att betala 498,20 kr. 49820 × 12 / 112 = 5337,86 öre, avrundat 5338.
    expect(summera(vego, 1, 20)).toEqual({
      delsummaOre: 54900,
      rabattOre: 10980,
      fraktOre: 5900,
      attBetalaOre: 49820,
      momsOre: 5338,
    });
  });

  test('US2-T5: två snabbkassar (exakt 800 kr) får fri frakt', () => {
    expect(summera(snabb, 2, 0)).toMatchObject({ fraktOre: 0, attBetalaOre: 80000 });
  });

  test('US2-T6: en familjekasse (699 kr) kostar 59 kr i frakt', () => {
    expect(summera(familj, 1, 0)).toMatchObject({ fraktOre: 5900, attBetalaOre: 75800 });
  });

  test('frakten är 59 kr för små beställningar och fri för stora', () => {
    expect(frakt(50000)).toBe(5900);
    expect(frakt(100000)).toBe(0);
  });

  test('en beställning går att summera', () => {
    const summering = summera(vego, 1, 0);
    expect(summering).toBeDefined();
  });
});
