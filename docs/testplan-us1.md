# Testplan US-1: Lägga en beställning

Förväntade resultat kommer från US-1 i `krav/user-stories.md` och från felkoderna i `openapi.yaml`, som är en del av kontraktet. I kolumnen Varför står ibland hur koden beter sig i dag, men bara för att bedöma sannolikheten.

## Dokumentstatus

Detta är den ursprungliga testplanen för US-1. Status för implementerade tester och senare ändringar finns i `docs/teststrategi.md` och `docs/testresultat-fore-efter.md`. 

## Risker

S = sannolikhet, K = konsekvens, båda 1–3. Riskvärde = S × K (1–9). Prio 1 är högst. Vid lika riskvärde går högst K först, och därefter lägst id.

| Prio | Id | Kategori | Risk | Drabbar | Hur det märks | S | K | Riskvärde (S × K) | Varför |
|---|---|---|---|---|---|---|---|---|---|
| 1 | R1 | Teknik | Bryttiden räknas som måndag 00:00 UTC i stället för söndag 23.59 svensk tid | Kund och kök | Beställningar tas emot upp till 1 h (vintertid) eller 2 h (sommartid) efter bryttiden. Kunden betalar för en kasse som kanske inte packas. | 3 | 3 | 9 | En beställning måndag 00:30 svensk tid till vecka 46 godtogs när jag provade. |
| 2 | R2 | Teknik | Ett fel i aviseringstjänsten får hela servern att stanna | Alla kunder | API:et slutar svara för alla tills servern startas om | 3 | 3 | 9 | Felet fångas inte (`void this.aviserare.skicka(...)`). När aviseringen kastade ett fel avslutades processen med kod 1. |
| 3 | R5 | Användning | Webbformuläret registrerar en ny kund vid varje beställning | Kunder som beställer igen eller försöker igen | Andra beställningen stoppas med "Det finns redan en kund med den e-postadressen". Ett nytt försök efter `BETALTJANST_SVARAR_INTE` stoppas på samma sätt. | 3 | 3 | 9 | Formuläret anropar alltid `POST /kunder` före beställningen, men feltexten säger "Försök igen". |
| 4 | R8 | Säkerhet | Vem som helst kan beställa i en annan kunds namn | Kund | Pengar dras från någon annans konto | 3 | 3 | 9 | Det finns ingen inloggning, och kundnumren går i följd. |
| 5 | R4 | Data | Kunden debiteras två gånger, eller debiteras utan att få någon beställning | Kund | Dubbel dragning efter ett dubbelklick, eller dragning utan beställning | 2 | 3 | 6 | Det finns ingen idempotensnyckel. Om debiteringen går igenom men svaret försvinner skapas ingen beställning. |
| 6 | R3 | Teknik | Betaltjänsten svarar inte alls, och anropet hänger | Kund | Sidan laddar utan slut i stället för att visa felet | 2 | 2 | 4 | Anropet till betaltjänsten har ingen tidsgräns, men AK4 förutsätter att vi märker att den inte svarar. |
| 7 | R6 | Data | Veckor som inte går att beställa till tas emot | Kund och kök | Beställning till en vecka som inte finns (2027-W53 blir 2028-W01) eller till en vecka långt fram | 2 | 2 | 4 | Koden kontrollerar bara formatet och att veckonumret är 1–53. 2027-W53 och 2030-W01 godtogs. |
| 8 | R10 | Teknik | Meddelandet når aldrig kunden, och ingen märker det | Kund | Kunden vet inte att beställningen gick igenom eller när kassen kommer | 2 | 2 | 4 | Meddelandet skickas en gång, utan nytt försök och utan loggning. |
| 9 | R13 | Användning | En giltig beställning avvisas | Kund och verksamhet | Kunden kan inte beställa | 1 | 3 | 3 | Huvudflödet är testat, men går det sönder stannar försäljningen. |
| 10 | R7 | Data | Ogiltigt antal eller okänd kund godkänns | Verksamhet | Beställningar med 0, 4 eller 2,5 kassar, eller utan kund | 1 | 2 | 2 | Kontrollerna finns, men API:et gör om antal med `Number()`, så `"2"` och `null` tolkas utan att det syns. |
| 11 | R9 | Användning | Meddelandet anger inte leveransdagen tydligt | Kund | Kunden får ett veckonummer i stället för ett datum | 2 | 1 | 2 | Det är oklart om "tisdag vecka 46" räcker som leveransdag. |
| 12 | R11 | Användning | En vecka i formuläret hinner passera bryttiden medan sidan är öppen | Kund | Kunden fyller i allt och får sedan `BRYTTID_PASSERAD` | 2 | 1 | 2 | Veckorna hämtas bara när sidan laddas. |
| 13 | R12 | Teknik | Fel felkod när flera saker är fel | Klient och kund | Kunden rättar fel sak först | 2 | 1 | 2 | Kraven säger inte i vilken ordning kontrollerna görs. |

## Testfall

Exemplen för bryttiden gäller leveransvecka 2026-W46, som börjar måndag 9 november. Bryttiden är då söndag 8 november kl. 23.59. Tiderna i tabellen är svensk tid (se F1). Fall märkta **gräns** testar ett gränsvärde.

| Id | Risk | Indata | Förväntat resultat |
|---|---|---|---|
| T1 | R13 (AK1) | Registrerad kund, `vego`, antal 1, vecka 2026-W46, onsdag 4 nov | 201, status `BETALD`. Kunden får ett meddelande med leveransdagen. |
| T2 | R13, R7 (AK1) gräns | antal 3 | 201, status `BETALD` |
| T3 | R7 (AK2) gräns | antal 0 | 400 `OGILTIGT_ANTAL`, ingen beställning |
| T4 | R7 (AK2) gräns | antal 4 | 400 `OGILTIGT_ANTAL`, ingen beställning |
| T5 | R7 (AK2) | antal −1 | 400 `OGILTIGT_ANTAL` |
| T6 | R7 (AK2) | antal 2,5, `"2"`, eller fältet saknas | **OSÄKER** (F4) |
| T7 | R1 (AK3) gräns | söndag 8 nov 23.58 | 201, status `BETALD` |
| T8 | R1 (AK3) gräns | söndag 8 nov 23.59.30 | **OSÄKER** (F2): gäller hela minuten 23.59? |
| T9 | R1 (AK3) gräns | måndag 9 nov 00.00 | 409 `BRYTTID_PASSERAD` |
| T10 | R1 (AK3) | måndag 9 nov 00.30 (vintertid) | 409 `BRYTTID_PASSERAD` |
| T11 | R1 (AK3) | Vecka 2026-W24, måndag 8 juni 01.30 (sommartid) | 409 `BRYTTID_PASSERAD` |
| T12 | R1 (AK3) | onsdag 11 nov, alltså inne i leveransveckan | 409 `BRYTTID_PASSERAD` |
| T13 | R6 (AK1) | Den tredje veckan i `/leveransveckor` | 201, status `BETALD` |
| T14 | R6 (AK1) | 2030-W01 | **OSÄKER** (F3): går den att beställa till? |
| T15 | R6 gräns | 2027-W53 (veckan finns inte) | 400 `OGILTIG_VECKA` |
| T16 | R6 gräns | 2026-W53 (veckan finns) | 201 om bryttiden inte har passerat |
| T17 | R6 gräns | `2026-W00`, `2026-W54`, `2026-46` | 400 `OGILTIG_VECKA` |
| T18 | R3, R4 (AK4) | Betaltjänsten svarar med fel | 502 `BETALTJANST_SVARAR_INTE`. Ingen beställning skapas, och ingen finns i plocklistan för veckan. |
| T19 | R3 (AK4) | Betaltjänsten svarar inte alls | **OSÄKER** (F5): `BETALTJANST_SVARAR_INTE` efter hur lång tid? Ingen beställning skapas. |
| T20 | R4 (AK4) | Betaltjänsten debiterar, men svaret försvinner | **OSÄKER** (F6): ska debiteringen återföras? |
| T21 | R4 | Samma beställning skickas två gånger direkt efter varandra | **OSÄKER** (F7): en eller två beställningar? |
| T22 | R5 (AK1) | E2e: en kund som redan har beställt beställer igen via webben | En ny betald beställning |
| T23 | R5 (AK4) | E2e: betaltjänsten svarar inte första gången, och kunden försöker igen | Andra försöket ger en betald beställning |
| T24 | R2, R10 (AK1) | Aviseringstjänsten kastar ett fel | **OSÄKER** (F8) om beställningen ska gälla. Oavsett svar ska nästa anrop till API:et få ett svar. |
| T25 | R9, R10 (AK1) | Beställning till 2026-W46 | Meddelandet anger leveransdagen, tisdag 10 november 2026. **OSÄKER** (F9) om ett veckonummer räcker. |
| T26 | R8 (AK1) | Beställning med en annan kunds `kundId`, utan inloggning | **OSÄKER** (F10): hur visar kunden vem hen är? |
| T27 | R7 (AK5) | `kundId` `k-9999` (finns inte) | 404 `KUND_SAKNAS`, ingen debitering |
| T28 | R12 (AK2, AK3) | antal 4 och passerad bryttid | **OSÄKER** (F11): vilken felkod? |
| T29 | R12 (AK2, AK5) | Okänd kund och antal 0 | **OSÄKER** (F11): vilken felkod? |
| T30 | R11 (AK3) | E2e: bryttiden passerar medan formuläret är öppet | Kunden ser "Det är för sent att ändra den här leveransveckan." |

## Frågor till verksamheten

- **F1:** Gäller bryttiden svensk tid, inklusive sommartid?
- **F2:** Betyder "söndag 23.59" till och med 23.59.59, eller till exakt 23.59.00?
- **F3:** Vilka veckor går att beställa till? Bara de tre som visas i formuläret, eller alla veckor framåt?
- **F4:** Ska ett antal som inte är ett heltal (2,5, `"2"`, ett saknat fält) avvisas med `OGILTIGT_ANTAL`?
- **F5:** Hur länge ska vi vänta på betaltjänsten innan kunden får `BETALTJANST_SVARAR_INTE`?
- **F6:** Om pengarna har dragits men svaret från betaltjänsten försvann, ska dragningen återföras, eller ska beställningen skapas?
- **F7:** Ska samma beställning som skickas två gånger direkt efter varandra bli en beställning eller två?
- **F8:** Gäller beställningen även om meddelandet inte kan skickas? Ska vi försöka skicka igen?
- **F9:** Räcker "tisdag vecka 46" som leveransdag, eller ska datumet stå med?
- **F10:** Hur ska vi veta att den som beställer är kunden själv? Behövs inloggning?
- **F11:** När en beställning har flera fel, vilken felkod ska kunden få?

## Att börja med

Börja med testerna för de fyra risker som har prio 1–4: R1 (T7–T12), R2 (T24), R5 (T22–T23) och R8 (T26).

- T9–T11, T22–T23 och den del av T24 som gäller att servern ska fortsätta svara kommer att gå röda med dagens kod.
- T26 och resten av T24 kan inte skrivas klart förrän F8 och F10 är besvarade.

`tests/enhet/bestallningar.test.ts` testar bara sin egen mock och aldrig `Bestallningar`. AK1–AK5 saknar alltså enhetstester i dag.

## Granskning av agentens testplan

### Styrkor
- Riskerna är indelade i relevanta kategorier.
- Riskerna är bedömda enligt kursens skala 1–3.
- Testfallen har riskreferenser.
- Gränsvärden för antal, veckor och bryttid finns med.
- Osäkra verksamhetsregler är dokumenterade.

### Identifierade brister
- Flera förväntade resultat kräver verksamhetsbeslut.
- Testnivå saknas och kompletteras efter föreläsning 2.
- Betalningsscenarierna kräver tydligare verksamhetsregler.
- Kundidentitet och autentisering behöver utredas.
