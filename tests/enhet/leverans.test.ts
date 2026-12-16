import { describe, expect, test } from 'vitest';

import { arForeBryttid, mandagIVecka } from '../../src/leverans';

describe('leverans', () => {
  test('vecka 46 år 2026 börjar måndag 9 november', () => {
    expect(mandagIVecka('2026-W46').toISOString().slice(0, 10)).toBe('2026-11-09');
  });

  test('det går att beställa på fredagen men inte på onsdagen i leveransveckan', () => {
    const fredagenFore = new Date('2026-11-06T12:00:00Z');
    const onsdagenI = new Date('2026-11-11T12:00:00Z');
    expect(arForeBryttid(fredagenFore, '2026-W46')).toBe(true);
    expect(arForeBryttid(onsdagenI, '2026-W46')).toBe(false);
  });
});

// Bryttiden är söndag kl. 23.59 veckan före leveransveckan (US-1 AK3, US-4 AK2).
// Samma regel gäller både beställning och avbokning (grundfel G1 i teststrategin), så
// gränsvärdena testas en gång här. Tiderna anges i svensk tid med tidszon: +01:00 är
// vintertid och +02:00 sommartid. 23.59.00 och 23.59.59 testas inte, eftersom
// förväntat resultat väntar på SF2 (US1-T8, US4-T5, US4-T6).
describe('bryttid', () => {
  test('US1-T7, US4-T4: söndag 23.58.59 svensk tid är före bryttiden', () => {
    expect(arForeBryttid(new Date('2026-11-08T23:58:59+01:00'), '2026-W46')).toBe(true);
  });

  test('US1-T9, US4-T7: måndag 00.00.00 svensk tid är efter bryttiden', () => {
    expect(arForeBryttid(new Date('2026-11-09T00:00:00+01:00'), '2026-W46')).toBe(false);
  });

  test('US1-T10, US4-T8: måndag 00.30 svensk vintertid är efter bryttiden', () => {
    expect(arForeBryttid(new Date('2026-11-09T00:30:00+01:00'), '2026-W46')).toBe(false);
  });

  test('US1-T11, US4-T9: måndag 01.30 svensk sommartid är efter bryttiden', () => {
    expect(arForeBryttid(new Date('2026-06-08T01:30:00+02:00'), '2026-W24')).toBe(false);
  });
});
