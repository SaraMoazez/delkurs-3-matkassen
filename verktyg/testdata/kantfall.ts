// Kantfall som generatorn blandar in i den syntetiska testdatan.
//
// Varje kantfall har en källa: den risk i docs/teststrategi.md eller det krav i
// krav/user-stories.md som det kommer från.
//
// Föreläsningens exempel på kantfall var: postnummer med mellanslag, ett enda namn,
// dubbelnamn med flera delar, e-post med stora bokstäver, alla allergier samt lägsta
// och högsta postnumret i området. Kantfall som är sådana, eller ligger nära dem,
// har `egen: false` och räknas inte som våra egna.
//
// `egen: true` har bara kantfall som kommer ur Matkassens affärsregler och inte finns
// bland föreläsningens exempel: rabatt-under-fri-frakt och valkommen20-igen.

export type Kantfallstyp =
  | 'titel-i-namn'
  | 'suffix-i-namn'
  | 'epost-dubblett-versaler'
  | 'rabatt-under-fri-frakt'
  | 'valkommen20-igen'
  | 'postnummer-grans'
  | 'namn-ett-ord'
  | 'antal-utanfor-grans';

export type Kantfallsbeskrivning = {
  egen: boolean;
  kalla: string;
  beskrivning: string;
};

export const KANTFALL: Record<Kantfallstyp, Kantfallsbeskrivning> = {
  // NÄRA FÖRELÄSNINGENS "dubbelnamn med flera delar". fakerSV skapar själv namn som
  // "Dr. Astrid Gustafsson" (titel eller suffix i cirka 16 % av person.fullName()
  // med seed 20261216). Etiketten ska visa förnamnets initial och efternamnet
  // (US-3 AK6). Risk US3-R2, värde 9. Antagande: kända titlar ignoreras på etiketten.
  // Det här kantfallet hittade felet i etikett() (se sessionslogg/2026-12-16-testdata.md).
  'titel-i-namn': {
    egen: false,
    kalla: 'US3-R2, US-3 AK6',
    beskrivning: 'Titel före förnamnet, t.ex. "Dr." eller "Prof."',
  },
  // NÄRA FÖRELÄSNINGENS "dubbelnamn med flera delar". Samma ursprung som titeln,
  // men suffixet hamnar där koden letar efter efternamnet ("Sonja Pålsson Jr."
  // får inte bli "S. JR."). US3-R2, US-3 AK6.
  'suffix-i-namn': {
    egen: false,
    kalla: 'US3-R2, US-3 AK6',
    beskrivning: 'Suffix efter efternamnet, t.ex. "Jr.", "II" eller "PhD"',
  },
  // FÖRELÄSNINGENS "e-post med stora bokstäver", här kombinerat med en relation:
  // en kund som redan finns registrerar sig igen och skriver e-postadressen
  // med versaler och blanksteg. Det ska ändå räknas som samma adress (US-3 AK4,
  // EPOST_FINNS). Kräver en relation till en tidigare genererad kund. Risk US3-R1
  // gäller HTTP-statusen, inte den här kontrollen.
  'epost-dubblett-versaler': {
    egen: false,
    kalla: 'US-3 AK4',
    beskrivning: 'Samma e-post som en tidigare kund, med versaler och blanksteg',
  },
  // EGET (inte bland föreläsningens exempel). Rabatten räknas före frakten
  // (US-2 AK2), och fri frakt gäller först när summan EFTER rabatt är 800 kr (AK5).
  // 2 snabbkassar = 800 kr, men med VALKOMMEN20 blir summan 640 kr, så frakten ska
  // vara 59 kr. Risk US2-R2.
  'rabatt-under-fri-frakt': {
    egen: true,
    kalla: 'US2-R2, US-2 AK2 och AK5',
    beskrivning: '2 snabbkassar med VALKOMMEN20: 640 kr efter rabatt, alltså frakt',
  },
  // EGET (inte bland föreläsningens exempel). Relation mellan kund och
  // beställningar: VALKOMMEN20 på kundens andra beställning ska avvisas
  // (US-2 AK3, RABATTKOD_BARA_FORSTA). Risk US2-R4.
  'valkommen20-igen': {
    egen: true,
    kalla: 'US2-R4, US-2 AK3',
    beskrivning: 'VALKOMMEN20 på kundens andra beställning',
  },
  // FÖRELÄSNINGENS "lägsta och högsta postnumret i området" (10000, 19999), plus
  // värdena precis utanför (09999, 20000). Leveransområdet 10–19 (US-3 AK3), US3-T12–T15.
  'postnummer-grans': {
    egen: false,
    kalla: 'US3-R5, US-3 AK3',
    beskrivning: 'Postnummer 09999, 10000, 19999 eller 20000',
  },
  // FÖRELÄSNINGENS "ett enda namn". US3-T28: etiketten får inte krascha.
  // Formatet är OSÄKER (SF29), så bara "kraschar inte" kontrolleras.
  'namn-ett-ord': {
    egen: false,
    kalla: 'US3-R2, US3-T28',
    beskrivning: 'Namn med ett enda ord, t.ex. "Cher"',
  },
  // ALLMÄNT gränsvärde, inte eget: 0 och 4 kassar (US-1 AK2, OGILTIGT_ANTAL).
  'antal-utanfor-grans': {
    egen: false,
    kalla: 'US-1 AK2',
    beskrivning: 'Antal 0 eller 4',
  },
};
