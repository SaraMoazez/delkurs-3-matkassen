import { afterAll, beforeAll, describe, expect, test } from 'vitest';

import { startaTestserver, type Testserver } from './hjalp';

// Integrationstester ur kontraktet (openapi.yaml): ett test per svar.
// Tillsammans med api.test.ts täcker de alla svar för två anrop:
//   POST /kunder:               201 (api.test.ts), 400 (här). 409 EPOST_FINNS saknas ännu, se sessionsloggen.
//   GET  /bestallningar/{id}:   200 (här), 404 (api.test.ts)

// Onsdag 4 november 2026. Vecka 46 går fortfarande att beställa till.
const klocka = () => new Date('2026-11-04T10:00:00Z');

describe('API enligt kontraktet', () => {
  let server: Testserver;

  beforeAll(async () => {
    server = await startaTestserver({ klocka });
  });

  afterAll(async () => {
    await server.stang();
  });

  // US3-T15 (US3-R5): postnumret ligger precis utanför leveransområdet 10000–19999.
  test('POST /kunder svarar 400 UTANFOR_LEVERANSOMRADE för postnummer 20000', async () => {
    const { status, svar } = await server.anropa('POST', '/kunder', {
      namn: 'Cecilia Ek',
      epost: 'cecilia@example.com',
      postnummer: '20000',
    });
    expect(status).toBe(400);
    expect(svar.fel).toBe('UTANFOR_LEVERANSOMRADE');
  });

  test('GET /bestallningar/{id} svarar 200 med beställningen för en beställning som finns', async () => {
    const kund = await server.anropa('POST', '/kunder', {
      namn: 'David Berg',
      epost: 'david@example.com',
      postnummer: '11455',
    });
    const bestallning = await server.anropa('POST', '/bestallningar', {
      kundId: kund.svar.id,
      kasse: 'vego',
      antal: 1,
      vecka: '2026-W46',
    });

    const { status, svar } = await server.anropa('GET', `/bestallningar/${bestallning.svar.id}`);
    expect(status).toBe(200);
    expect(svar.id).toBe(bestallning.svar.id);
    expect(svar.kundId).toBe(kund.svar.id);
    expect(svar.status).toBe('BETALD');
  });
});
