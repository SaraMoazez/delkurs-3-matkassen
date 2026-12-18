import { describe, expect, test } from 'vitest';

import { rabattprocent } from '../../src/rabattkoder';

// US-2 AK4: "HOST10 gäller till och med 31 december 2026 och SOMMAR15 till och med
// 31 augusti 2026." Sista giltiga dag tolkas som svensk tid (Europe/Stockholm), även
// sommartid. Det är fråga F1 i testplanen och SF1 i teststrategin, som inte är besvarad.
// Risk: US2-R3, rabattkoder går ut vid midnatt UTC i stället för svensk tid.
// S×K = 3×1 = 3, prio 7 i docs/testplan-us2.md.
// Tiderna anges med tidszon: +01:00 är vintertid och +02:00 sommartid.

const utfall = (kod: string, tid: string): number | string => {
  try {
    return rabattprocent(kod, 0, new Date(tid));
  } catch (fel) {
    return (fel as { kod: string }).kod;
  }
};

describe('rabattkodernas sista giltiga dag (US2-R3)', () => {
  test('US2-T19: HOST10 den 31 december 2026 kl. 23.30 svensk tid ger 10 %', () => {
    expect(utfall('HOST10', '2026-12-31T23:30:00+01:00')).toBe(10);
  });

  test('US2-T20: HOST10 den 1 januari 2027 kl. 00.00.30 svensk tid har gått ut', () => {
    expect(utfall('HOST10', '2027-01-01T00:00:30+01:00')).toBe('RABATTKOD_UTGANGEN');
  });

  test('US2-T21: SOMMAR15 den 31 augusti 2026 kl. 23.30 svensk sommartid ger 15 %', () => {
    expect(utfall('SOMMAR15', '2026-08-31T23:30:00+02:00')).toBe(15);
  });

  test('US2-T22: SOMMAR15 den 1 september 2026 kl. 00.30 svensk sommartid har gått ut', () => {
    expect(utfall('SOMMAR15', '2026-09-01T00:30:00+02:00')).toBe('RABATTKOD_UTGANGEN');
  });

  test('US2-T23: SOMMAR15 den 15 december 2026 har gått ut', () => {
    expect(utfall('SOMMAR15', '2026-12-15T12:00:00+01:00')).toBe('RABATTKOD_UTGANGEN');
  });
});
