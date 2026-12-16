# Testplan US-2: Pris, rabatt och frakt

Förväntade resultat kommer från US-2 i `krav/user-stories.md` och från felkoderna i `openapi.yaml`, som är en del av kontraktet. I kolumnen Varför står ibland hur koden beter sig i dag, men bara för att bedöma sannolikheten.

Priserna är inklusive 12 % moms. Därför är momsdelen av ett belopp `belopp × 12 / 112`, avrundat till närmaste öre (AK7). Enligt AK6 gäller det hela beloppet att betala, alltså även frakten. Alla förväntade momsbelopp bygger på kravets 12 %, och de ändras bara om kravet ändras.

## Dokumentstatus

Detta är den ursprungliga testplanen för US-1. Status för implementerade tester och senare ändringar finns i docs/teststrategi.md och docs/testresultat-fore-efter.md. 

## Risker

S = sannolikhet, K = konsekvens, båda 1–3. Riskvärde = S × K (1–9). Prio 1 är högst. Vid lika riskvärde går högst K först, och därefter lägst id.

| Prio | Id | Kategori | Risk | Drabbar | Hur det märks | S | K | Riskvärde (S × K) | Varför |
|---|---|---|---|---|---|---|---|---|---|
| 1 | R1 | Data | Momsen räknas som 12 % av beloppet, inte som momsdelen av ett pris inklusive moms | Kund och bokföring | Kvittot visar för hög moms, 72,96 kr i stället för 65,14 kr för en vegokasse med frakt. Momsredovisningen blir fel. | 3 | 3 | 9 | Koden räknar `belopp × 12 / 100`, och e2e-testet "momsen visas på kvittot" förväntar sig det felaktiga värdet. |
| 2 | R14 | Data (extern) | Momssatsen ändras utanför projektet, och kravets 12 % slutar gälla | Kund och bokföring | Fel moms på alla kvitton | 2 | 3 | 6 | Regeringen har föreslagit en tillfällig sänkning av matmomsen från 2026. Det är en verksamhetsrisk. Testerna följer kravets 12 % tills ett nytt krav är beslutat, så risken har inget eget testfall. |
| 3 | R2 | Data | Fri frakt gäller först över 800 kr, inte vid exakt 800 kr | Kund | Två snabbkassar (800 kr) kostar 859 kr i stället för 800 kr | 3 | 2 | 6 | Koden jämför med `>` i stället för `>=`. Det gav 59 kr frakt när jag provade. |
| 4 | R4 | Säkerhet | `VALKOMMEN20` kan användas igen med ett nytt konto och en annan e-postadress | Verksamhet | 20 % rabatt på varje beställning | 3 | 2 | 6 | Bara tidigare beställningar på samma kundnummer räknas, och e-postadressen verifieras inte. |
| 5 | R8 | Användning | Kunden ser inte totalpris, rabatt och frakt förrän efter betalningen | Kund | Kunden betalar utan att veta summan | 3 | 2 | 6 | Storyn säger "innan jag betalar", men det finns inget anrop som visar priset före beställningen. Formuläret visar bara kassens styckpris. |
| 6 | R12 | Data | Fel kassepris eller delsumma | Kund | Kunden debiteras fel belopp | 1 | 3 | 3 | Priserna står på ett ställe och är testade, men ett fel drabbar varje beställning. |
| 7 | R3 | Teknik | Rabattkoder går ut vid midnatt UTC, inte vid midnatt svensk tid | Kund och verksamhet | `HOST10` godtas till 01.00 den 1 januari, och `SOMMAR15` godtogs till 02.00 den 1 september | 3 | 1 | 3 | Sista stund är 23.59.59 UTC. Skadan är en extra timmes rabatt, men `HOST10` går ut om två veckor. |
| 8 | R6 | Data | Rabatten dras efter frakten i stället för före | Kund | Fel frakt när rabatten drar summan under 800 kr | 1 | 2 | 2 | Ordningen är rätt i dag, men inget test täcker fallet där rabatten tar summan under gränsen. |
| 9 | R10 | Data | Fler än en rabattkod godtas | Verksamhet | Kunden får dubbel rabatt | 1 | 2 | 2 | API:et tar bara emot ett textfält, men det är oklart vad som ska hända om kunden skriver två koder. |
| 10 | R13 | Data | Kvittot saknar ett fält, eller beloppen går inte ihop | Kund | Att betala är inte delsumma − rabatt + frakt, eller ett fält är tomt | 1 | 2 | 2 | Beloppen räknas på ett ställe, men webben och API:et visar dem var för sig. |
| 11 | R7 | Data | Ett halvt öre avrundas åt fel håll | Kund och bokföring | Momsen skiljer 1 öre | 2 | 1 | 2 | Kravet säger inte åt vilket håll ett halvt öre går. `HOST10` på en familjekasse ger en momsdel på exakt 73,725 kr. |
| 12 | R9 | Användning | En rabattkod med små bokstäver eller mellanslag behandlas annorlunda än kunden väntar sig | Kund | Kunden får `OKAND_RABATTKOD` för `valkommen20`, eller tvärtom | 2 | 1 | 2 | Kravet säger inget. Koden godtar i dag både små bokstäver och mellanslag. |
| 13 | R11 | Data | `VALKOMMEN20` behandlas fel efter en avbokad beställning | Kund | En kund som avbokat sin första beställning förlorar välkomstrabatten, eller får den fast hen inte ska | 2 | 1 | 2 | Koden räknar inte avbokade beställningar. Kravet säger "tidigare betald beställning", och en avbokad beställning har varit betald. |
| 14 | R5 | Teknik | Två första beställningar som kommer samtidigt får båda `VALKOMMEN20` | Verksamhet | Dubbel välkomstrabatt | 1 | 1 | 1 | Tidigare beställningar räknas före betalningen, så två anrop samtidigt ser båda noll tidigare beställningar. |

## Testfall

Om inget annat står görs beställningen tisdag 15 december 2026 av en kund utan tidigare beställningar. Belopp anges i kronor. I testerna räknas de i ören. Fall märkta **gräns** testar ett gränsvärde.

| Id | Risk | Indata | Förväntat resultat |
|---|---|---|---|
| T1 | R12 (AK1) | 1 snabbkasse | Delsumma 400,00 kr |
| T2 | R12 (AK1) | 2 vegokassar | Delsumma 1 098,00 kr |
| T3 | R12 (AK1) | 3 familjekassar | Delsumma 2 097,00 kr |
| T4 | R12 | `GET /kassar` | Snabbkassen 400 kr, Vegokassen 549 kr, Familjekassen 699 kr |
| T5 | R2 (AK5) gräns | 2 snabbkassar, ingen kod (exakt 800 kr) | Frakt 0,00 kr, att betala 800,00 kr |
| T6 | R2 (AK5) gräns | 1 familjekasse, ingen kod (699 kr) | Frakt 59,00 kr, att betala 758,00 kr |
| T7 | R6 (AK2, AK5) | 2 snabbkassar och `HOST10` (800 kr före rabatt, 720 kr efter) | Rabatt 80,00 kr, frakt 59,00 kr, att betala 779,00 kr |
| T8 | R6 (AK2, AK5) | 2 vegokassar och `VALKOMMEN20` (878,40 kr efter rabatt) | Rabatt 219,60 kr, frakt 0,00 kr, att betala 878,40 kr |
| T9 | R1 (AK6, AK7) | 1 vegokasse, ingen kod | Att betala 608,00 kr, varav moms 65,14 kr |
| T10 | R1 (AK6, AK7) | 2 snabbkassar, ingen kod | Att betala 800,00 kr, varav moms 85,71 kr |
| T11 | R1, R13 (AK2, AK6) | 1 vegokasse och `VALKOMMEN20` | Delsumma 549,00, rabatt 109,80, frakt 59,00, att betala 498,20, moms 53,38 kr |
| T12 | R7 (AK7) | 1 familjekasse och `HOST10` (att betala 688,10 kr) | Moms 73,72 eller 73,73 kr. **OSÄKER** (F2) |
| T13 | R13 (AK6) | E2e: beställningen i T11 via webben | Kvittot visar delsumma, rabatt, frakt, att betala och moms med beloppen från T11 |
| T14 | R13 (AK6) | `GET /bestallningar/{id}` för beställningen i T11 | Samma fem belopp som på kvittot |
| T15 | R4, R11 (AK3) | `VALKOMMEN20` när kunden har en tidigare betald beställning | 400 `RABATTKOD_BARA_FORSTA` |
| T16 | R11 (AK3) | `VALKOMMEN20` när kundens enda tidigare beställning är avbokad | **OSÄKER** (F3) |
| T17 | R4 (AK3) | Samma person, samma adress, ny e-postadress och nytt konto, `VALKOMMEN20` | **OSÄKER** (F4) |
| T18 | R5 (AK3) | Två första beställningar med `VALKOMMEN20` som skickas samtidigt | Högst en får rabatten. Den andra får 400 `RABATTKOD_BARA_FORSTA`. |
| T19 | R3 (AK4) gräns | `HOST10` den 31 december 2026 kl. 23.30 svensk tid | Rabatt 10 % |
| T20 | R3 (AK4) gräns | `HOST10` den 1 januari 2027 kl. 00.00.30 svensk tid | 400 `RABATTKOD_UTGANGEN` (förutsatt svensk tid, F1) |
| T21 | R3 (AK4) gräns | `SOMMAR15` den 31 augusti 2026 kl. 23.30 svensk tid | Rabatt 15 % |
| T22 | R3 (AK4) gräns | `SOMMAR15` den 1 september 2026 kl. 00.30 svensk tid | 400 `RABATTKOD_UTGANGEN` (förutsatt svensk tid, F1) |
| T23 | R3 (AK4) | `SOMMAR15` den 15 december 2026 | 400 `RABATTKOD_UTGANGEN` |
| T24 | R10 (AK2) | Rabattkod `HOST10 VALKOMMEN20` | Avvisas och ger ingen rabatt. **OSÄKER** (F5): vilken felkod? |
| T25 | R9 | Rabattkod `valkommen20`, ` HOST10 ` eller tom sträng | **OSÄKER** (F6) |
| T26 | R9 | Rabattkod `GRATIS` | 400 `OKAND_RABATTKOD` |
| T27 | R8 | E2e: kunden har fyllt i formuläret men inte betalat | **OSÄKER** (F7). Storyn säger att kunden ska se vad beställningen kostar innan betalningen. |

## Frågor till verksamheten

1. **F1:** Gäller rabattkodernas sista giltiga dag till midnatt svensk tid?
2. **F2:** Hur avrundas ett exakt halvt öre: uppåt, eller till närmaste jämna öre?
3. **F3:** Räknas en avbokad beställning som en "tidigare betald beställning" när `VALKOMMEN20` prövas?
4. **F4:** Ska `VALKOMMEN20` spärras för en person som skapar ett nytt konto, till exempel med samma namn och adress?
5. **F5:** Vad ska hända om kunden anger två rabattkoder, och vilken felkod ska kunden få?
6. **F6:** Ska rabattkoder godtas oavsett versaler och med mellanslag runt? Räknas en tom kod som ingen kod?
7. **F7:** Ska kunden se delsumma, rabatt, frakt och att betala innan hen betalar, som storyn säger? I så fall behöver kontraktet ett nytt anrop.
8. **F8 (R14):** Ska 12 % gälla även framöver, om matmomsen sänks? Svaret ändrar inte testernas förväntade resultat förrän det finns ett beslutat nytt krav.
9. **F9:** Har frakten i verkligheten samma momssats som kassarna? Testerna följer AK6 och räknar 12 % på hela beloppet att betala. Även här krävs ett nytt krav för att ändra det.

## Att börja med

Börja med testerna för de risker som har högst prio: R1 (T9–T11) och R2 (T5). R14 är en extern risk och har inget eget testfall. Den bevakas genom F8.

T5 och T9–T11 kommer att gå röda med dagens kod.

Två av dagens tester behöver ses över:

- E2e-testet "momsen visas på kvittot" (`tests/e2e/pris.spec.ts`) förväntar sig 72,96 kr. Enligt kravet ska det vara 65,14 kr.
- Två enhetstester i `tests/enhet/pris.test.ts` kan inte upptäcka fel:
  - "momsen räknas på beloppet" räknar ut det förväntade värdet med samma formel som koden.
  - "noll kassar går inte att beställa" går igenom även om inget fel kastas.

## Granskning av agentens testplan

### Styrkor
- Riskerna är indelade i relevanta kategorier.
- Riskerna är bedömda enligt kursens skala 1–3.
- Testfallen har riskreferenser.
- Gränsen för fri frakt testas vid exakt 800 kr.
- Rabatt före frakt testas.
- Momsen kontrolleras mot kravets beräkningsregel.
- Agenten har identifierat två enhetstester som inte kan upptäcka fel.

### Identifierade brister
- Flera förväntade resultat kräver verksamhetsbeslut.
- Testnivå saknas och kompletteras efter föreläsning 2.
- Momssatsens giltighet och fraktens momssats behöver bekräftas.
- Regler för avrundning av exakt halvt öre behöver förtydligas.
