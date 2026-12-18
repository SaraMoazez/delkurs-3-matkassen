# Karantän för tester som väntar på åtgärd

Dokumenterat: 2026-12-16

Det här dokumentet listar tester som är borttagna från den vanliga testkörningen och väntar på åtgärd. Dokumentationsdatumet är den dag listan skrevs. Det är **inte** dagen då testerna sattes i karantän, för den är okänd (se "Bakgrund").

## Bakgrund

- **Var testerna ligger:** de tre testerna finns i `tests/instabila/`. De ingår inte i `npm test`, eftersom `vitest.config.ts` bara tar med `tests/enhet` och `tests/integration`. Ingen av CI-grindarna i `.github/workflows/test.yml` kör dem heller.
- **Hur de körs:** bara med `npm run test:instabila`, som använder den egna konfigurationen `vitest.instabila.config.ts`.
- **Varför de är avstängda:** enligt kommentaren i `vitest.instabila.config.ts` togs testerna ur `npm test` eftersom de "ibland blir röda", och "ingen har tagit reda på varför".
- **Karantändatum:** testerna och konfigurationen finns redan i startkoden, commit `39fcd82` från 2026-11-21. Det visar när de kom in i repot, inte när de sattes i karantän. Karantändatumet är okänt.

**Följd för täckningen.** Så länge testerna ligger i karantän kontrollerar ingen grind att kunden får ett meddelande när en beställning läggs, eller att en betald beställning får en betalningsreferens via `SimuleradBetaltjanst`.

## Underlag

**Upprepade körningar den 16 december 2026.** Alla tre testfilerna kördes 30 gånger med `npx vitest run --config vitest.instabila.config.ts`. Dessutom kördes `tests/instabila/kundregister.test.ts` 10 gånger med `--sequence.shuffle`. Inga filer ändrades.

| Test | Röda körningar |
|---|---|
| `avisering.test.ts` | 3 av 30 |
| `betalning.test.ts` | 7 av 30 |
| `kundregister.test.ts`, båda testerna nedan | 0 av 30 i fast ordning, 4 av 10 i slumpad ordning |

Siffrorna är stickprov, inte uppmätta felfrekvenser.

**Ordningen i undersökningen.** Bara det här går att belägga i sessionsloggarna och i det här dokumentet:

| Steg | När | Vad | Belägg |
|---|---|---|---|
| 1 | 15 december 2026 | Att `kundregister.test.ts` delar `standardregister` och beror på körordningen noterades vid granskningen av befintliga tester. Ingen körning av testet är dokumenterad den dagen. | `sessionslogg/2026-12-15.md:70`. Loggens testkörningar gäller bara `npm test` och `npm run test:e2e`, som inte tar med `tests/instabila/`. |
| 2 | 16 december 2026 | Alla tre filerna kördes 30 gånger i fast ordning | Avsnittet "Underlag" ovan |
| 3 | 16 december 2026 | `kundregister.test.ts` kördes 10 gånger i slumpad ordning | Avsnittet "Underlag" ovan |
| 4 | 16 december 2026 | Orsakerna bestämdes ur koden och ur körningarna | Avsnittet "Bedömning" nedan |

**Det som inte går att belägga:**
- **Ordningen mellan steg 2–4.** Ingen sessionslogg från den 16 december beskriver arbetet med karantänen. Det här dokumentet säger "Dessutom kördes" om körningarna i slumpad ordning men anger ingen tid.
- **Ordningen mellan testerna.** Inget underlag visar i vilken ordning de tre testerna undersöktes.
- **Kodläsningen och körningarna.** Inget underlag visar om orsakerna i koden söktes före eller efter körningarna.
- **En fast ordning för diagnos.** Det finns inget underlag för att undersökningen följde en bestämd ordning för diagnos, till exempel delat tillstånd, sedan tid och sist slump.

## Tester i karantän

### 1. Kunden får ett meddelande när beställningen är lagd

| | |
|---|---|
| **Fil** | `tests/instabila/avisering.test.ts` |
| **Test** | kunden får ett meddelande när beställningen är lagd |
| **Observerat** | 3 röda av 30 körningar |
| **Orsak** | **Tidsberoende.** `Bestallningar.lagg()` väntar inte på aviseringen. Den startas med `void this.aviserare.skicka(...)` (`src/bestallningar.ts:65`). `SimuleradAviserare` tar slumpmässigt 60–140 ms på sig (`src/avisering.ts:17`), men testet väntar en fast tid på 120 ms. När aviseringen tar längre tid än så har inget meddelande hunnit sparas, och testet blir rött. |
| **Ansvarig** | Backendutvecklare |
| **Planerad åtgärd** | Göra aviseringens hantering och testets väntan deterministiska |
| **Dokumenterat** | 2026-12-16 |
| **Slutdatum** | 2027-01-08. Senare än för de två andra, eftersom åtgärden kräver ett val av lösning och julhelgen ligger emellan. |

### 2. En beställning blir betald och får en betalningsreferens

| | |
|---|---|
| **Fil** | `tests/instabila/betalning.test.ts` |
| **Test** | en beställning blir betald och får en betalningsreferens |
| **Observerat** | 7 röda av 30 körningar |
| **Orsak** | **Slumpmässigt fel i beroendet.** Testet skapar `SimuleradBetaltjanst` med standardinställningarna, där `felandel` är 0,15 (`src/betalning.ts:22`). I 15 % av anropen kastar betaltjänsten `BETALTJANST_SVARAR_INTE` (`src/betalning.ts:30`), och då blir testet rött. |
| **Ansvarig** | Backendutvecklare |
| **Planerad åtgärd** | Använda en deterministisk konfiguration av betaltjänsten i testet |
| **Dokumenterat** | 2026-12-16 |
| **Slutdatum** | 2026-12-23 |

### 3. Kundregistret: sök via e-post och antal kunder

| | |
|---|---|
| **Fil** | `tests/instabila/kundregister.test.ts` |
| **Tester** | kunden går att hitta via sin e-postadress, och registret innehåller en kund |
| **Observerat** | 0 röda av 30 körningar i fast ordning. 4 röda av 10 i slumpad ordning (`--sequence.shuffle`). Vart och ett av de två testerna var rött i 4 av de 10 körningarna. Om de var röda i samma körningar registrerades inte. |
| **Orsak** | **Delat tillstånd och beroende av körordningen.** Alla tre testerna i filen använder den delade instansen `standardregister` (`src/kunder.ts:70`). De två testerna förutsätter att det första testet, "en ny kund registreras", redan har registrerat Anna Svensson. I en annan ordning finns kunden inte, eller så har registret fel antal kunder. Det noterades första gången i `sessionslogg/2026-12-15.md`. |
| **Ansvarig** | Testansvarig |
| **Planerad åtgärd** | Isolera testernas registerinstanser och testdata |
| **Dokumenterat** | 2026-12-16 |
| **Slutdatum** | 2026-12-23 |

Det första testet i filen, "en ny kund registreras", var inte rött i någon av körningarna. Det ligger ändå i samma fil och i samma karantän, eftersom de två andra testerna bygger på att det körs först.

## Bedömning

- **Orsakerna** ovan bygger på koden och på de observerade körningarna. De är inte bekräftade genom att felen har rättats och testerna sedan blivit stabila. Det sker först när åtgärderna är genomförda.
- **Testerna är inte fel i sig.** De kontrollerar rimliga beteenden. Instabiliteten kommer av slump och tid i de simulerade beroendena, och av delat tillstånd mellan testerna.
- **Felen i testerna, inte i Matkassen:**
  - **Betalningstestet:** att betaltjänsten ibland svarar med `BETALTJANST_SVARAR_INTE` är ett avsiktligt beteende i simuleringen.
  - **Aviseringstestet:** Matkassen väntar avsiktligt inte på aviseringen. Felet ligger i testets antagande att aviseringen alltid hinner bli klar på 120 ms.

## Uppföljning

- **Slutdatum:** beslutade den 16 december 2026. 2026-12-23 gäller för `betalning.test.ts` och `kundregister.test.ts`, och 2027-01-08 för `avisering.test.ts`.
- **När ett slutdatum passeras** utan att testet är åtgärdat görs ett av två:
  - Testet tas bort, och täckningen ersätts på annat sätt.
  - En ny bedömning görs, med en ny orsak och ett nytt slutdatum som skrivs in här. Ett slutdatum får inte bara skjutas upp utan en ny bedömning.
- **Efter en åtgärd:** testet körs upprepade gånger, också i slumpad ordning, innan det flyttas tillbaka till `npm test`. Därefter tas det bort ur den här listan.
- **Om ett test inte åtgärdas:** det behöver beslutas om testet ska tas bort helt. Då behöver täckningen ersättas på annat sätt.

Tester som körs i den vanliga sviten men har kvalitetsbrister ligger inte i karantän och tas inte upp här. De finns i `sessionslogg/2026-12-16-mutation.md`.
