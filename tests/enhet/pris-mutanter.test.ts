import { describe, expect, test } from 'vitest';

import { hittaKasse } from '../../src/pris';

// Tester som dödar mutanter i src/pris.ts som överlevde npm run test:mutation
// den 16 december 2026. Facit kommer ur kraven och kontraktet, inte ur koden:
// - kassarnas namn och portioner: pristabellen i US-2 (krav/user-stories.md)
// - OKAND_KASSE med status 400: POST /bestallningar i openapi.yaml

describe('kassarna enligt pristabellen i US-2', () => {
  test('snabbkassen heter Snabbkassen, har 2 portioner och kostar 400 kr', () => {
    expect(hittaKasse('snabb')).toMatchObject({ namn: 'Snabbkassen', portioner: 2, prisOre: 40000 });
  });

  test('vegokassen heter Vegokassen, har 4 portioner och kostar 549 kr', () => {
    expect(hittaKasse('vego')).toMatchObject({ namn: 'Vegokassen', portioner: 4, prisOre: 54900 });
  });

  test('familjekassen heter Familjekassen, har 4 portioner och kostar 699 kr', () => {
    expect(hittaKasse('familj')).toMatchObject({ namn: 'Familjekassen', portioner: 4, prisOre: 69900 });
  });
});

describe('okänd kasse enligt kontraktet', () => {
  test('en kasse som inte finns ger OKAND_KASSE med status 400', () => {
    expect(() => hittaKasse('lyx')).toThrow(expect.objectContaining({ kod: 'OKAND_KASSE', status: 400 }));
  });
});
