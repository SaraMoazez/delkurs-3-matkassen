# Incident: betalda kassar saknades hos köket, vecka 46

| | |
|---|---|
| **Incident** | Natten mot måndag 9 november 2026 |
| **Larm** | Måndag 9 november 2026 kl. 09.12, via kundtjänst (`incident/README.md`) |
| **Utredd** | 16 december 2026, ur loggarna i `incident/` och koden i repot. Kompletterad samma dag med incidenttester (avsnitt 6), rotorsaksanalys (avsnitt 8), samma typ av fel på andra ställen (avsnitt 9) och lärdomar (avsnitt 10). Kompletterad 18 december 2026 med rättningen av samma fel i rabattkoderna (avsnitt 9). |
| **Status** | Grundorsaken är identifierad. Rättningen av bryttiden finns på `main` men är **inte** driftsatt enligt något underlag i repot. Samma fel i rabattkoderna är rättat i arbetskopian den 18 december 2026 men är **inte** committat. |

**Märkning i dokumentet**
- **Fakta** är belagda av en loggrad (fil och radnummer), av koden eller av en körning.
- **Bedömning** är en slutsats dragen ur fakta.
- **Hypotes** är en möjlig förklaring som inte är belagd.
- **Rekommendation** är ett förslag som inte är beslutat.

**Utan skuldbeläggning.** Rapporten är skriven utan att någon skuldbeläggs. Den beskriver vad som hände och varför systemet tillät det: kraven, kontraktet, koden, testerna och arbetssättet. Den pekar inte ut någon person. Där ett val i koden beskrivs, till exempel att sista stund räknades i UTC, gäller frågan varför ingenting fångade valet, inte vem som gjorde det.

Alla tider är svensk tid (CET, UTC+1). Loggarna anger UTC, och UTC-tiden står inom parentes där den behövs.

## 1. Incidentbeskrivning

**Fakta**
- **Larmet** (`incident/README.md:9`): sju kunder hade betalat för en kasse till vecka 46 och fått en bekräftelse, men köket packade bara de 44 beställningarna i plocklistan. Kunderna var k-2118, k-2764, k-2033, k-2907, k-2450, k-2281 och k-2615.
- **Vad som hände:** de sju kunderna beställde mellan kl. 00.03 och 00.57 måndag natt. Det var efter att plocklistan för vecka 46 hade skapats kl. 00.00.00. Ordertjänsten godkände ändå beställningarna, betaltjänsten debiterade kunderna, API:et svarade 201 och kunderna fick en bekräftelse. Beställningarna kom aldrig med i plocklistan.
- **Konsekvenser:**
  - Sju kunder debiterades totalt **7 916,00 kr** för kassar som inte packades.
  - Alla sju fick bekräftelsen "Din kasse levereras tisdag vecka 46."
  - Kundtjänst fick sju samtal.
- **Antalet beställningar:** loggarna innehåller 51 beställningar till vecka 46: 44 före plocklistan och 7 efter. De 7 är exakt kunderna i larmet. Ingen annan beställning till vecka 46 hamnade utanför plocklistan.

| Kund | Beställning | Tid | Debiterat |
|---|---|---|---|
| k-2118 | b-7458 | 00.03 | 2 097,00 kr |
| k-2764 | b-7460 | 00.11 | 459,00 kr |
| k-2033 | b-7462 | 00.19 | 608,00 kr |
| k-2907 | b-7463 | 00.27 | 1 098,00 kr |
| k-2450 | b-7464 | 00.38 | 2 097,00 kr |
| k-2281 | b-7466 | 00.46 | 1 098,00 kr |
| k-2615 | b-7467 | 00.57 | 459,00 kr |

## 2. Tidslinje

Alla rader är **fakta** ur loggarna.

| Svensk tid | UTC | Händelse | Källa |
|---|---|---|---|
| sön 8 nov 22.04 | 21:04 | Första kontrollen av bryttiden. Bryttiden för vecka 46 anges som `2026-11-09T00:00:00.000Z`, alltså **mån 01.00 svensk tid**. | `order.jsonl:2` |
| 23.40 | 22:40 | Sista kontrollen av bryttiden före driftsättningen, med samma värde | `order.jsonl:93` |
| 23.41 | 22:41 | Ordertjänsten stoppas i version 2.14.0 och startas i version 2.14.1, med ändringen "Snabbare utskrift av plocklistan" | `order.jsonl:96–97` |
| 23.47 | 22:47 | Första kontrollen av bryttiden efter driftsättningen, med samma värde | `order.jsonl:99` |
| 23.52–00.05 | 22:52–23:05 | Bankens gateway svarar långsamt. Två debiteringar avbryts med `debiterat: false` (k-2574 och k-2112). | `betalning.jsonl` |
| 23.59.13 | 22:59:13 | Sista beställningen till vecka 46 före plocklistan: `b-7457` | `order.jsonl:120` |
| **mån 9 nov 00.00.00** | 23:00:00 | Plocklistan för vecka 46 startar enligt schemat "måndag 00:00 Europe/Stockholm". Den skapas kl. 00.00.00.480 med **44 beställningar**, sista `b-7457`, och skickas till köket. | `order.jsonl:121–123` |
| **00.03–00.57** | 23:03–23:57 | De sju kunderna beställer vecka 46. Varje beställning får `fore_bryttid`, skapas, debiteras, får svaret 201 och en bekräftelse. | Se nedan |
| 01.04, 01.31, 02.12, 07.48 | 00:04–06:48 | Fyra beställningar till vecka 46 avvisas med `efter_bryttid` och svaret 409 `BRYTTID_PASSERAD` | `order.jsonl:157, 164, 175, 258`, `api.jsonl:181, 193, 209, 342` |
| 07.00 | 06:00 | Köket börjar packa 44 kassar | `order.jsonl:243` |
| 09.12 | 08:12 | Kundtjänst larmar | `incident/README.md` |

**Loggrader för de sju kunderna**, i samma ordning som i tabellen i avsnitt 1:

| Händelse | Rader |
|---|---|
| Kontroll av bryttiden med `fore_bryttid` | `order.jsonl:125, 131, 136, 140, 144, 150, 154` |
| Beställningen skapad | `order.jsonl:126, 132, 137, 141, 145, 151, 155` |
| Debiteringen klar | `betalning.jsonl:143, 151, 156, 160, 164, 170, 174` |
| Svar 201 | `api.jsonl:139, 147, 154, 160, 164, 172, 178` |
| Bekräftelse skickad | `avisering.jsonl:74, 78, 82, 85, 88, 92, 95` |

## 3. Hypoteser

| Hypotes | Resultat | Talar för | Talar emot |
|---|---|---|---|
| **Bryttiden räknas i UTC, men plocklistan görs vid svensk midnatt** | **Bekräftad som grundorsak** (se avsnitt 4) | Alla 57 kontroller av bryttiden för vecka 46 under natten anger midnatt UTC. Beställningar godtogs fram till 00.57 och avvisades från 01.04. De sju beställningarna efter plocklistan är exakt kunderna i larmet. Incidenttesterna återskapar felet mot `drift-2.14.1` (avsnitt 6). | Inget i loggarna. Koden för plocklistejobbet finns inte i repot, så att listan görs vid svensk midnatt bygger på schemat och tiden i loggen (`order.jsonl:121–123`). |
| **Den nya versionen 2.14.1 ändrade bryttiden** | **Avfärdad** | Driftsättningen skedde samma kväll, kl. 23.41, alltså före de sju beställningarna (`order.jsonl:96–97`). | Bryttiden var densamma i alla 35 kontroller före driftsättningen och alla 22 efter (`order.jsonl:2, 93, 99`). Koden i `src/` är densamma i taggen `drift-2.14.1` som i startkoden `39fcd82`. |
| **Den nya versionen 2.14.1 flyttade plocklistan och gjorde felet synligt** | **Öppen, inte belagd** | Ändringen i 2.14.1 gällde plocklistan: "Snabbare utskrift av plocklistan" (`order.jsonl:96–97`). Om version 2.14.0 körde plocklistan vid midnatt UTC (01.00 svensk tid) kunde inga beställningar komma efter listan. | Inget i loggarna visar att schemat ändrades. Loggarna visar bara schemat efter driftsättningen, och koden för plocklistejobbet finns inte i repot. Se avsnitt 7. |
| **Fel i bankens gateway** | **Avfärdad** | Bankens gateway svarade långsamt 23.52–00.05, och två debiteringar avbröts (`betalning.jsonl`). | De två avbrutna debiteringarna gällde k-2574 och k-2112. Ingen av dem skapade någon beställning, och ingen av dem finns bland de sju. De sju debiterades utan problem. |
| **Fel i aviseringen** | **Avfärdad** | Tre varningar om långsam SMTP | Alla sju kunderna fick sin bekräftelse. |
| **En tjänst var nere** | **Avfärdad** | Inget i loggarna | Alla 552 hälsokontroller (138 per fil) svarade `ok`. |
| **Avbokningar påverkade plocklistan** | **Avfärdad** | Inget i loggarna | Loggen för API:et innehåller inga avbokningar, bara `GET /leveransveckor`, `POST /bestallningar` och `GET /bestallningar/{id}`. |

## 4. Grundorsak

**Fakta: kravet.** "Bryttiden är söndag kl. 23.59 veckan före leveransveckan" (`krav/user-stories.md:19`, US-1 AK3). Samma bryttid gäller avbokning (US-4 AK2). Kravet anger ingen tidszon. Frågan om svensk tid gäller är SF1 i `docs/teststrategi.md` och är **OBESVARAD**. Kravtexten är densamma i taggen `drift-2.14.1` som på `main`.

**Bedömning: kravet avser svensk tid.** Plocklistejobbet körs enligt "måndag 00:00 Europe/Stockholm", och kunderna finns i Sverige. Det är ändå en tolkning tills SF1 är besvarad.

**Fakta: koden i drift.** Den lokala taggen `drift-2.14.1` har anteckningen "Koden som var i drift natten mot 9 november 2026 (ordertjänsten 2.14.1)". I den versionen sätter `src/leverans.ts` bryttiden till måndagens midnatt i **UTC**:

```ts
export function bryttid(vecka: string): Date {
  return mandagIVecka(vecka);   // måndag 00:00 UTC
}
```

Det är samma kod som i startkoden `39fcd82`.

**Fakta: loggarna.** Ordertjänsten räknade med bryttiden `2026-11-09T00:00:00.000Z` för vecka 46, alltså mån 01.00 svensk tid. Plocklistejobbet körs enligt schemat "måndag 00:00 Europe/Stockholm" (`order.jsonl:121`).

**Bedömning.**
- **Grundorsaken** är att `bryttid()` räknar i UTC i stället för i svensk tid. Ordertjänsten och plocklistejobbet räknar därför med olika tidpunkter för samma gräns.
- **Fönstret:** mellan svensk midnatt och 01.00 godkänns och debiteras beställningar som aldrig kommer med i plocklistan. På vintertid är fönstret en timme. På sommartid är det två timmar, eftersom skillnaden mot UTC då är två timmar.
- **Grundfel G1:** felet är känt i teststrategin som grundfel G1 (risk US1-R1 och US4-R1) och beskrivs i `docs/testresultat-fore-efter.md`.

## 5. Åtgärder

### Genomförda

- **Rättningen av `bryttid()` finns på `main`.**
  - Commit `d8dcfd2` (16 december 2026). Den finns också i `origin/main`.
  - `bryttid()` räknar nu måndagens midnatt i svensk tid (`Europe/Stockholm`), både på vintertid och sommartid (`src/leverans.ts`). Beskrivningen finns i `docs/testresultat-fore-efter.md`.
- **Rättningen är inte driftsatt.** Inget underlag i repot visar att den har driftsatts. Det enda underlaget om driften är taggen `drift-2.14.1`, och den innehåller UTC-felet. Incidenten är alltså rättad i koden, men inte i drift.
- **Regressionstester** finns och körs i CI-grind 1 (se avsnitt 6).
- **Rabattkoderna rättade, 18 december 2026, inte committat.** Samma typ av tidszonsfel i `src/rabattkoder.ts` är rättat. Beräkningen av svensk tid ligger nu i en gemensam funktion, `svenskMidnatt()` i `src/svensktid.ts`, som både `bryttid()` och rabattkoderna använder. Se avsnitt 9.

### Föreslagna (rekommendationer, inte beslutade)

1. **Driftsätta rättningen** av `bryttid()`.
2. **Integrationstest US1-T12** (och US4-T10 för avbokning). Det ska visa att `POST /bestallningar` ger 409 `BRYTTID_PASSERAD` efter bryttiden, via API:et och inte bara i funktionen. Testfallet är planerat i teststrategin men inte skrivet.
3. **Samma bryttid överallt.** Plocklistejobbet och ordertjänsten bör hämta bryttiden från samma källa, `bryttid()`.
4. **Skydd i ordertjänsten** mot att en beställning skapas för en vecka vars plocklista redan är gjord, oberoende av hur bryttiden räknas.
5. **Övervakning:** ett larm när en beställning skapas för en vecka efter att plocklistan har skapats.
6. **Committa och driftsätta rättningen av rabattkoderna** före den 31 december 2026, när `HOST10` går ut (avsnitt 9).

### Kräver beslut

- **Tidszonen (SF1, OBESVARAD):** gäller tidsgränserna svensk tid, även på sommartid? Rättningen av `bryttid()`, incidenttesterna, rättningen av rabattkoderna och testerna US2-T20 och US2-T22 bygger alla på att svaret är ja.
- **De sju kunderna:** återbetalning, eller en kasse packad i efterhand. Det beslutar verksamheten.
- **Tidigare veckor:** om de ska utredas, och vad som i så fall görs för kunder som har drabbats (se avsnitt 7).
- **Sista sekunden före bryttiden (SF2, OBESVARAD):** gäller 23.58.59 eller 23.59.59? Rättningen tillåter beställningar till och med 23.59.59. `b-7457` skapades kl. 23.59.13 och kom med i plocklistan. Med tolkningen att bryttiden är 23.59.00 skulle den beställningen också ha kommit efter bryttiden. Den påverkade inte de här kunderna.

## 6. Regressionstest

Testerna finns i `tests/enhet/leverans.test.ts`, under `describe('bryttid')`. De anropar `arForeBryttid()` med en inskickad tidpunkt med tidszon. Det förväntade resultatet kommer ur kravet, inte ur koden.

| Test | Indata | Förväntat | Vad det verifierar |
|---|---|---|---|
| `US1-T9, US4-T7: måndag 00.00.00 svensk tid är efter bryttiden` | `2026-11-09T00:00:00+01:00`, vecka 2026-W46 | `false` | Att bryttiden har passerat vid svensk midnatt. Det är exakt tidpunkten då plocklistan skapades i incidenten. |
| `US1-T10, US4-T8: måndag 00.30 svensk vintertid är efter bryttiden` | `2026-11-09T00:30:00+01:00`, vecka 2026-W46 | `false` | Att en beställning inne i incidentens fönster, 00.00–01.00 på vintertid, avvisas. Alla sju beställningarna låg i det fönstret. |

**Fakta: körningar den 16 december 2026.** Testerna kördes mot koden i taggen `drift-2.14.1`, i en separat katalog, och mot `main`.

| Kod | US1-T9 | US1-T10 |
|---|---|---|
| `drift-2.14.1` (koden i drift) | **Rött** | **Rött** |
| `main` (rättningen) | Grönt | Grönt |

US1-T11 (måndag 01.30 sommartid, vecka 2026-W24) gav samma resultat och täcker fönstret på sommartid. US1-T7 (söndag 23.58.59) var grönt i båda versionerna, så rättningen flyttade inte gränsen åt fel håll. Före och efter finns också dokumenterade i `docs/testresultat-fore-efter.md`.

### Incidenttester

Två nya testfiler spelar upp natten med tidpunkterna ur loggarna. De prövar `Bestallningar` med en fejkad betaltjänst och aviserare. Det förväntade resultatet kommer ur kravet (US-1 AK3), tolkat som svensk tid (SF1).

| Fil | Vad testet prövar |
|---|---|
| `tests/enhet/incident-k2764.test.ts` | k-2764 (`req-f83605`) beställer en snabbkasse till vecka 46 kl. 00.11 (23:11:09 UTC), efter plocklistan. Förväntat: 409 `BRYTTID_PASSERAD`, ingen debitering, ingen bekräftelse, ingen beställning och en oförändrad plocklista. |
| `tests/enhet/incident-w46.test.ts` | Tre fall. Bryttiden för vecka 46 är `2026-11-08T23:00:00.000Z`. Hela natten spelas upp: `b-7457` kl. 23.59.13 godtas, och alla sju kunderna avvisas med 409 utan debitering. `kommandeVeckor` erbjuder inte vecka 46 efter 00.00, men i drift erbjöd `/leveransveckor` den till 00.55 (`api.jsonl`). |

**Fakta: körningar den 16 december 2026.**

| Kod | `incident-k2764` | `incident-w46` |
|---|---|---|
| `drift-2.14.1`, uppackad med `git archive` i en separat katalog | **Rött**: "promise resolved … instead of rejecting" | Inte kört mot taggen. Mot en kopia av `main` där `bryttid()` returnerade `mandagIVecka(vecka)`, alltså driftens beteende: **rött** i alla tre fallen. |
| `main` | Grönt | Grönt, även med `TZ=UTC`, `TZ=Europe/Stockholm` och `TZ=America/New_York` |

Hela sviten på `main` med de nya filerna: 524 av 524 gröna.

**Begränsningar i incidenttesterna**
- Samma som ovan: bara enhetsnivå och inte plocklistejobbet.
- Testerna överlappar. `incident-w46` täcker k-2764 och de andra sex kunderna.
- Tidsstämpeln för k-2118 är kontrollerad mot `order.jsonl:125`. För de andra sex är sekunderna tagna ur utredningen och millisekunderna satta till `.000`. Alla ligger mitt i fönstret, så det påverkar inte utfallet.

### Gränsen efter rättningen

**Fakta:** `arForeBryttid()` på `main` jämför `nu < bryttid`, så själva gränsögonblicket räknas som efter bryttiden. Värdena är körda mot koden.

| Tidpunkt (svensk tid) | UTC | Resultat |
|---|---|---|
| sön 8 nov 23.59.00 | 22:59:00Z | Före bryttiden: beställningen godtas |
| sön 8 nov 23.59.30 | 22:59:30Z | Före bryttiden: beställningen godtas |
| sön 8 nov 23.59.59.999 | 22:59:59.999Z | Före bryttiden: beställningen godtas |
| mån 9 nov 00.00.00.000 | 23:00:00.000Z | Efter bryttiden: 409 `BRYTTID_PASSERAD` |
| mån 9 nov 00.00.00.001 | 23:00:00.001Z | Efter bryttiden: 409 `BRYTTID_PASSERAD` |
| sön 5 juli 23.59.59 (vecka 2026-W28, sommartid) | 21:59:59Z | Före bryttiden |
| mån 6 juli 00.00.00 | 22:00:00Z | Efter bryttiden |

**Bedömning:** om SF2 besvaras med att sista sekunden är 23.58.59, godtar koden en minut för mycket.

**Begränsningar**
- **Bara enhetsnivå:** testerna prövar funktionen `arForeBryttid()`, inte att `POST /bestallningar` svarar 409. Integrationstestet US1-T12 saknas.
- **Inte plocklistejobbet:** testerna prövar inte att ordertjänsten och plocklistejobbet använder samma gräns. Plocklistejobbet finns inte i repot.
- **Sista minuten:** 23.59.00–23.59.59 testas inte, eftersom SF2 är obesvarad (US1-T8, US4-T5 och US4-T6).
- **Bara funktionen:** testerna skyddar mot att `bryttid()` åter räknar i UTC. De skyddar inte mot andra vägar för en beställning att komma in efter plocklistan.

## 7. Begränsningar i utredningen

- **Tidigare veckor:** loggarna täcker bara söndag 22.00 till måndag 09.30. Koden har haft UTC-felet sedan startkoden, så tidigare veckor kan ha haft beställningar mellan 00.00 och 01.00 som inte kom med i plocklistan. Det har inte kunnat verifieras.
- **Driftsättningens roll:** loggraden säger bara "Snabbare utskrift av plocklistan". Om 2.14.0 körde plocklistan vid en annan tid går inte att avgöra, eftersom loggar från tidigare körningar och koden för plocklistejobbet saknas. Det är också den starkaste invändningen mot förklaringen: om felet funnits sedan startkoden, varför märktes det först nu? Driftsättningen skedde 19 minuter före den första plocklistan med felet.
- **Koden i drift:** att `drift-2.14.1` är exakt den kod som körde bygger på taggens anteckning. Loggens bryttid, midnatt UTC, stämmer med koden i taggen. Versionerna av de andra tjänsterna är okända.
- **Underlaget i övrigt:** loggarna lästes med skript som räknade och filtrerade händelser. Raderna för k-2764 och plocklistejobbet lästes enskilt. De övriga sex kunderna kontrollerades via sina `korrelationsId`.
- **Pengar och kassar:** att debiteringarna gick igenom och att köket packade 44 kassar bygger på loggraderna och larmet. Det är inte kontrollerat hos banken eller i köket.
- **De avbrutna debiteringarna:** om k-2574 och k-2112 försökte igen efter att loggen slutar är okänt.
- **Kundtjänstens uppslag:** av de sju anropen `GET /bestallningar/{id}` på morgonen är bara det för k-2764 kontrollerat enskilt (`api.jsonl`, kl. 09.13, status 200).

## 8. Rotorsaksanalys: fem varför

Analysen når fyra välgrundade varför. Det femte, varför felet inte upptäcktes före drift, kan bara besvaras delvis.

| # | Varför? | Svar | Underlag | Typ |
|---|---|---|---|---|
| 1 | Varför fick kunderna ingen kasse? | Beställningarna fanns inte i plocklistan som köket packade från, trots att de var skapade, debiterade och bekräftade. | `order.jsonl:122, 126` med flera, `betalning.jsonl`, `avisering.jsonl` | Fakta |
| 2 | Varför kom de inte med i plocklistan? | De skapades kl. 00.03–00.57, efter att listan skapades och skickades kl. 00.00. Plocklistan skapas en gång och uppdateras inte. Inget i koden varnar när en beställning kommer in efter att listan har skickats. | `order.jsonl:121–123` och inga senare plocklisterader, `src/bestallningar.ts:95–99` | Fakta |
| 3 | Varför godtogs beställningar efter plocklistan? | Ordertjänsten räknade bryttiden som 01.00, och plocklistejobbet körde 00.00. Samma gräns var definierad på två ställen med olika tidszon. Plocklistejobbet finns inte i repot. | Avsnitt 4. `drift-2.14.1:src/leverans.ts`, `order.jsonl:121` | Fakta |
| 4 | Varför räknade koden i UTC? | Kravet anger ingen tidszon, och `mandagIVecka` räknar med `Date.UTC`. SF1 är obesvarad. Varför UTC valdes går inte att belägga. Att kravets tystnad var orsaken är en bedömning. | `krav/user-stories.md:19`, `docs/teststrategi.md:311` | Fakta och bedömning |
| 5 | Varför upptäcktes felet inte före drift? | Det enda bryttidstestet i `drift-2.14.1` prövar fredag 12.00 och onsdag 12.00. Båda ligger minst 1,5 dygn från gränsen och är gröna i båda tidszonerna. Det fanns inget gränsvärdestest, inget test av sommar- och vintertid, inget test av att betalda beställningar kommer med i plocklistan och inget larm. Kunderna upptäckte felet nio timmar senare. | `git show drift-2.14.1:tests/enhet/leverans.test.ts`, `incident/README.md` | Fakta |

**Där analysen stannar.** Varför gränsvärdestester och teststrategi saknades före drift går inte att avgöra. Git-historiken börjar med startkoden `39fcd82` den 21 november 2026, efter incidenten, och arbetssättet före drift är inte dokumenterat. Gränsvärdestesterna och rättningen kom först den 16 december i `d8dcfd2`, samlade med testtäckning och prisrättningar.

## 9. Samma typ av fel på andra ställen

Koden på `main` genomsöktes den 16 december 2026 efter tidsberäkningar: `Date`, `UTC`, `toISOString` och `Date.now`. Sökningen gjordes om efter rättningen den 18 december (se "Genomsökning efter rättningen" nedan).

### Rabattkoder: samma fel, rättat 18 december 2026 (inte committat)

**Fakta: felet före rättningen**
- **Koden:** `src/rabattkoder.ts:33` satte sista stund till `${giltigTill}T23:59:59.999Z`, alltså midnatt UTC. Det är samma kod i `drift-2.14.1` som på `main` (`a26b365`). Den enda commit som har ändrat filen är startkoden `39fcd82`.
- **Kravet:** "`HOST10` gäller till och med 31 december 2026 och `SOMMAR15` till och med 31 augusti 2026" (`krav/user-stories.md:43`, US-2 AK4). Kravet anger ingen tidszon. `openapi.yaml:97` listar bara felkoden `RABATTKOD_UTGANGEN`.
- **Körningar mot koden före rättningen:**

| Kod | Tidpunkt (svensk tid) | Resultat | Kravet tolkat som svensk tid |
|---|---|---|---|
| `HOST10` | 1 jan 2027 00.30 | 10 % rabatt | `RABATTKOD_UTGANGEN` |
| `HOST10` | 1 jan 2027 00.59.59 | 10 % rabatt | `RABATTKOD_UTGANGEN` |
| `HOST10` | 1 jan 2027 01.00 | `RABATTKOD_UTGANGEN` | `RABATTKOD_UTGANGEN` |
| `SOMMAR15` | 1 sep 2026 01.30 | 15 % rabatt | `RABATTKOD_UTGANGEN` |
| `SOMMAR15` | 1 sep 2026 02.00 | `RABATTKOD_UTGANGEN` | `RABATTKOD_UTGANGEN` |

- **Känt men inte testat före den 18 december:** felet hittades den 15 december (`sessionslogg/2026-12-15.md:39`) och är risk US2-R3 med testfallen T19–T23 (`docs/testplan-us2.md:23, 56–60`). Inget test i `tests/` på `main` använder `RABATTKOD_UTGANGEN`, `giltigTill` eller `SOMMAR15` (`git grep` på `HEAD`).
- **Prioriteringen:** risken fick värdet 3 (sannolikhet 3, konsekvens 1) och ligger utanför riskmatrisen (`docs/teststrategi.md:75, 275`).

**Bedömning**
- Rabattkoder gällde en timme för länge på vintertid och två timmar för länge på sommartid. Skadan är rabatt som inte skulle ha getts, inte uteblivna kassar.
- `HOST10` går ut natten mot den 1 januari 2027. Felet hade alltså blivit aktuellt då, om rättningen inte driftsätts före dess.
- Rättningen `d8dcfd2` ändrade bara `src/leverans.ts`, fast teststrategin beskriver US2-R3 som samma typ av fel som G1 och SF1 gäller båda.

**Okänt:** om `SOMMAR15` användes mellan 00.00 och 02.00 den 1 september 2026. Incidentloggarna innehåller ingen rabattkod, och driftdata har inte kunnat läsas. Inga användare har rapporterat felet.

#### Test

Ny fil: `tests/enhet/rabattkod-giltighet.test.ts`. Testfallen kommer ur testplanen. Det förväntade resultatet kommer ur US-2 AK4, tolkat som svensk tid (SF1). Risk US2-R3, S×K 3×1 = 3, prio 7.

| Test | Indata (svensk tid) | Förväntat | Före rättningen | Efter rättningen |
|---|---|---|---|---|
| US2-T19 | `HOST10`, 31 dec 2026 23.30 | 10 % | Grönt | Grönt |
| US2-T20 | `HOST10`, 1 jan 2027 00.00.30 | `RABATTKOD_UTGANGEN` | **Rött**: fick 10 | Grönt |
| US2-T21 | `SOMMAR15`, 31 aug 2026 23.30 (sommartid) | 15 % | Grönt | Grönt |
| US2-T22 | `SOMMAR15`, 1 sep 2026 00.30 (sommartid) | `RABATTKOD_UTGANGEN` | **Rött**: fick 15 | Grönt |
| US2-T23 | `SOMMAR15`, 15 dec 2026 | `RABATTKOD_UTGANGEN` | Grönt | Grönt |

**Fakta: körningar den 18 december 2026.**
- Före rättningen: 2 röda och 3 gröna.
- Efter rättningen: 5 av 5 gröna. Hela sviten: 529 av 529. `npm run typecheck` och `npm run lint` utan fel.
- Testerna för rabattkoderna, bryttiden och incidenten är gröna även med `TZ=UTC` och `TZ=America/New_York`.
- Testhooken visade röda tester mellan de enskilda ändringarna, eftersom importerna lades till efter att funktionen användes. Det försvann när alla ändringar var på plats. Inga befintliga tester ändrades.

#### Rättningen

- **`src/svensktid.ts` (ny):** `svenskMidnatt(utcMidnatt)` ger ögonblicket då ett dygn börjar i svensk tid. Beräkningen av tidsskillnaden har flyttats hit från `src/leverans.ts`.
- **`src/rabattkoder.ts`:** en kod gäller till midnatt svensk tid mot dagen efter sista giltiga dag. Jämförelsen är `nu >= svenskMidnatt(nästa dag)`.
- **`src/leverans.ts`:** `bryttid()` anropar `svenskMidnatt(mandagIVecka(vecka))`. Beteendet är oförändrat.

#### Gränsen efter rättningen

**Fakta:** kört mot koden efter rättningen.

| Exempel | Svensk tid | UTC | Resultat |
|---|---|---|---|
| Precis före | 31 dec 2026 23.59.59.999 | 22:59:59.999Z | 10 % rabatt |
| På gränsen | 1 jan 2027 00.00.00.000 | 23:00:00.000Z | `RABATTKOD_UTGANGEN` (400) |
| Precis efter | 1 jan 2027 00.00.00.001 | 23:00:00.001Z | `RABATTKOD_UTGANGEN` (400) |
| `SOMMAR15` precis före | 31 aug 2026 23.59.59.999 | 21:59:59.999Z | 15 % rabatt |
| `SOMMAR15` på gränsen | 1 sep 2026 00.00.00.000 | 22:00:00.000Z | `RABATTKOD_UTGANGEN` (400) |

**Fakta:** en utgången kod avvisar hela beställningen. Felet kastas i `rabattprocent()` innan betaltjänsten anropas (`src/bestallningar.ts:45`), så kunden debiteras inte och ingen beställning skapas.

**Bedömning:** "till och med 31 december" tolkas som hela dygnet. Där är kravet tydligare än för bryttidens "kl. 23.59" (SF2). Tidszonen är fortfarande obestämd (SF1). Om UTC skulle gälla var den gamla koden rätt.

#### Fem varför

Inga användare har märkt felet. Analysen börjar därför med det som observerades vid testplaneringen. Den når fyra välgrundade varför. Det femte kan bara besvaras delvis.

| # | Varför? | Svar | Underlag | Typ |
|---|---|---|---|---|
| Observation | Vad sågs? | `HOST10` gav 10 % den 1 januari 2027 kl. 00.30 svensk tid. | `sessionslogg/2026-12-15.md:39` | Fakta |
| 1 | Varför gav koden rabatt efter sista giltiga dag? | Koden godtog `HOST10` till 00.59.59 svensk tid, och på sommartid till 01.59.59. | Körningar mot koden före rättningen | Fakta |
| 2 | Varför gällde koden för länge? | Sista stund var hårdkodad som `T23:59:59.999Z`, alltså UTC. | `git show HEAD:src/rabattkoder.ts`, rad 33 | Fakta |
| 3 | Varför räknades dagen i UTC? | Kravet, datan (`giltigTill: '2026-12-31'`) och kontraktet anger ingen tidszon, så den som skrev koden fick välja själv. Varför valet blev UTC går inte att belägga. | `krav/user-stories.md:43`, `openapi.yaml:97` | Fakta. Orsaken till valet är okänd. |
| 4 | Varför fångade inga tester felet? | Inget test prövade att en kod går ut. Integrationstesterna har en fast klocka, `2026-11-04T10:00:00Z`, långt från båda utgångsdatumen. T19–T23 var planerade men inte skrivna. | `git grep` på `HEAD`, `tests/integration/api.test.ts:6`, `kontrakt.test.ts:11` | Fakta |
| 5 | Varför skrevs testerna inte och varför rättades felet inte samtidigt med bryttiden? | Risken låg utanför matrisen (värde 3), det förväntade resultatet beror på den obesvarade SF1, och rättningen `d8dcfd2` ändrade bara `src/leverans.ts`, där beräkningen av svensk tid var privat. Att det var de här sakerna tillsammans som gjorde att felet blev liggande är en bedömning. | `docs/teststrategi.md:75, 311` | Fakta och bedömning |

**Det som gjorde felet möjligt:** ingen har bestämt i vilken tidszon tidsgränserna gäller, varken i kravet, i kontraktet eller i en gemensam funktion i koden. Varje modul räknade därför tid på sitt eget sätt. Det är samma orsak som bakom bryttidsfelet i incidenten.

**Där analysen stannar:** varför tidszonen aldrig bestämdes finns det inget underlag för.

**Mönster:** felet upptäcktes vid testplaneringen, inte av tester eller användare. Utan den hade det troligen syntes först efter nyår, och då bara om någon hade lagt märke till det.

### Genomsökning efter rättningen

Den 18 december 2026 söktes `src/`, `public/` och `verktyg/` igenom efter `Date`, `UTC`, `toISOString`, `toLocale`, `getDay`, `getHours`, `T23:59` och `Stockholm`. **Inga fler tidsgränser räknas i UTC.** Båda tidsgränserna som finns går nu via `svenskMidnatt()`.

| Ställe | Vad det gör | Bedömning |
|---|---|---|
| `src/leverans.ts:42` `bryttid()` | Bryttiden | Svensk tid, rättat |
| `src/rabattkoder.ts:36–37` | Rabattkodernas sista dag | Svensk tid, rättat. UTC används bara för att räkna fram nästa datum. |
| `src/leverans.ts:51–59` `kommandeVeckor` | Vilka veckor som erbjuds | Stegar veckor i UTC men filtrerar varje vecka genom `arForeBryttid`. Kört kl. 23.30 och 00.30 i november och kl. 01.30 i juni: rätt veckor i alla tre fallen. |
| `src/leverans.ts` `mandagIVecka`, `isoVecka` | Kalenderdatum för en ISO-vecka | UTC med avsikt, utan klockslag |
| `src/svensktid.ts` `svenskMidnatt` | Tidsskillnaden mot UTC | Mäter vid UTC-midnatt. Omställningen till och från sommartid sker kl. 01:00 UTC, aldrig mellan svensk midnatt och UTC-midnatt samma dygn. |
| `src/bestallningar.ts:60`, `src/app.ts:131` | Tidsstämplar med `toISOString()` | Ett ögonblick lagrat i UTC. Ingen gräns. |
| `src/app.ts:122, 139`, `src/logg.ts:23` | `Date.now()` | Svarstid och id i loggen. Ingen affärslogik. Klockan skickas in som beroende (`src/app.ts:47`). |
| `public/app.js` | Webbsidan | Visar veckorna som API:et skickar. Räknar inga tider. |
| `verktyg/` | Logg- och testdataverktyg | Ingen tidsgräns |

**Inte kontrollerat:** plocklistejobbet, där samma gräns i incidenten fanns på två ställen med olika tidszon, och tidsgränser i de andra tjänsterna. Koden finns inte i repot.

**Kvar i kraven:** så länge SF1 är obesvarad säger inget krav eller kontrakt att en ny tidsgräns ska räknas i svensk tid. Skyddet i dag är bara att `svenskMidnatt()` finns och att gränstesterna fångar fel i de gränser som redan finns.

## 10. Lärdomar

Alla punkter är **rekommendationer**.

**Krav**
1. Ange tidszonen i varje tidsgräns: "svensk tid (Europe/Stockholm), även sommartid". Besvara SF1 och uppdatera US-1 AK3, US-2 AK4 och US-4 AK2.
2. Besvara SF2 och skriv in gränsen som exempel i kravet, till exempel "23.59.59 godtas, 00.00.00 avvisas".
3. Skriv in i kravet att bryttiden och plocklistan är samma gräns: en godtagen beställning kommer alltid med i plocklistan.

**Testning**
4. Testa tidsgränser just före, på och just efter gränsen, både på vintertid och sommartid, med en inskickad klocka. Det förväntade resultatet ska komma ur kravet.
5. Testa att alla betalda beställningar för en vecka finns i plocklistan när den skapas.
6. Skriv de planerade testerna US1-T12 och US4-T10. US2-T19–T23 skrevs den 18 december (avsnitt 9).
7. Kör regressionstesterna mot den version som driftsätts. Taggen `drift-2.14.1` var det som gjorde att felet gick att bekräfta.
8. När ett grundfel rättas: sök efter samma typ av fel i resten av koden innan ärendet stängs.

**Arbetssätt**
9. Definiera en affärsgräns på ett enda ställe. Ordertjänsten och rabattkoderna använder sedan den 18 december samma beräkning av svensk tid, `svenskMidnatt()`. Plocklistejobbet bör också använda den.
10. Inför ett skydd och ett larm för beställningar som kommer in efter att plocklistan har skickats.
11. Lägg en rättning av ett produktionsfel i en egen commit som hänvisar till incidenten.
12. Följ upp att rättningen faktiskt är driftsatt, och att SF1 och SF2 är besvarade.
