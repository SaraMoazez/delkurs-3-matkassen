import { describe, expect, test } from 'vitest';

import { Kundregister, etikett } from '../../src/kunder';

// Kraven (US-3 AK6) säger bara att etiketten visar förnamnets initial, efternamnet
// och postnumret. Vad som gäller för ett namn med ett ord, eller för ett efternamn
// i flera delar, står inte i kraven. De förväntade resultaten nedan är därför vårt
// antagande, nedskrivet som svar på SF29 i docs/teststrategi.md (se även 6.1).
// Om verksamheten bestämmer något annat ändras antagandet, de här testerna och koden.

describe('etikett för ovanliga namn (antagande SF29)', () => {
  test('US3-T28: ett namn med ett enda ord visas i sin helhet med versaler', () => {
    const register = new Kundregister();
    const kund = register.registrera({
      namn: 'Cher',
      epost: 'cher@example.com',
      postnummer: '11455',
    });
    expect(etikett(kund)).toBe('CHER, 11455');
  });

  test('US3-T29: för ett efternamn i flera delar används sista ordet', () => {
    const register = new Kundregister();
    const kund = register.registrera({
      namn: 'Anna af Klint',
      epost: 'anna.af.klint@example.com',
      postnummer: '11455',
    });
    expect(etikett(kund)).toBe('A. KLINT, 11455');
  });
});
