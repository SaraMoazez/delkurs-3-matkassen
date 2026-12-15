# Testplan US-4: Avboka en beställning

Förväntade resultat kommer från US-4 i `krav/user-stories.md` och från felkoderna i `openapi.yaml`, som är en del av kontraktet. Belopp hämtas från US-2. I kolumnen Varför står ibland hur koden beter sig i dag, men bara för att bedöma sannolikheten.

"Beloppet" i AK1 tolkas som hela beloppet kunden betalade, alltså att betala på kvittot.

## Risker

S = sannolikhet, K = konsekvens, båda 1–3. Riskvärde = S × K (1–9). Prio 1 är högst. Vid lika riskvärde går högst K först, och därefter lägst id.

| Prio | Id | Kategori | Risk | Drabbar | Hur det märks | S | K | Riskvärde (S × K) | Varför |
|---|---|---|---|---|---|---|---|---|---|
| 1 | R1 | Teknik | Bryttiden räknas som måndag 00:00 UTC i stället för söndag 23.59 svensk tid | Kund och kök | Avbokning godtas upp till 1 h (vintertid) eller 2 h (sommartid) efter bryttiden. Kassen kan redan finnas på plocklistan när pengarna betalas tillbaka. | 3 | 3 | 9 | En avbokning måndag 00.30 svensk tid till vecka 46 godtogs när jag provade. Det är samma fel som R1 i US-1. |
| 2 | R3 | Säkerhet | Vem som helst kan avboka någon annans beställning | Kund | Kundens kasse uteblir utan att kunden har bett om det | 3 | 3 | 9 | Det finns ingen inloggning, och beställningsnumren går i följd (`b-5001`, `b-5002` …). |
| 3 | R6 | Teknik | Ett fel i aviseringstjänsten får hela servern att stanna | Alla kunder | API:et slutar svara tills servern startas om | 3 | 3 | 9 | Meddelandet skickas med `void` och felet fångas inte. Det är samma fel som R2 i US-1. |
| 4 | R2 | Data | Två avbokningar samtidigt, t.ex. ett dubbelklick, ger två återbetalningar | Verksamhet | Kunden får tillbaka beloppet två gånger | 2 | 3 | 6 | Statusen kontrolleras före återbetalningen men sätts först efter. Två samtidiga avbokningar gav två återbetalningar när jag provade. |
| 5 | R5 | Data | Återbetalningen går igenom men svaret försvinner, så beställningen står kvar som `BETALD` | Verksamhet och kök | Kassen packas fast pengarna är återbetalade, och en ny avbokning betalar tillbaka igen | 2 | 3 | 6 | Statusen ändras bara om svaret från betaltjänsten kommer fram. |
| 6 | R4 | Teknik | Återbetalningen misslyckas, och kunden får ett okänt fel | Kund | 500 `INTERNT_FEL` eller ett fel som inte finns i kontraktet. Kunden vet inte om avbokningen gick igenom. | 2 | 2 | 4 | Kontraktet har ingen felkod för en misslyckad återbetalning, och koden fångar inte felet. |
| 7 | R9 | Användning | Meddelandet om avbokningen når aldrig kunden, och ingen märker det | Kund | Kunden vet inte att avbokningen gick igenom | 2 | 2 | 4 | Meddelandet skickas en gång, utan nytt försök och utan loggning. |
| 8 | R7 | Data | En avbokad beställning finns kvar på plocklistan | Kök och verksamhet | En kasse som inte är betald packas och levereras | 1 | 3 | 3 | Plocklistan visar i dag bara betalda beställningar, men inget test kontrollerar det efter en avbokning. |
| 9 | R8 | Data | Fel belopp betalas tillbaka, t.ex. utan frakt eller utan att rabatten räknats bort | Kund | Kunden får tillbaka för lite eller för mycket | 1 | 3 | 3 | Återbetalningen skickar bara betalningsreferensen. Beloppet bestäms av betaltjänsten. |
| 10 | R13 | Användning | En giltig avbokning avvisas | Kund | Kunden kan inte avboka och betalar för en kasse hen inte kan ta emot | 1 | 3 | 3 | Huvudflödet är testat i e2e, men går det sönder drabbas alla som vill avboka. |
| 11 | R10 | Användning | Kunden vet inte hur länge det går att avboka | Kund | Kunden försöker för sent och får `BRYTTID_PASSERAD` | 2 | 1 | 2 | Kvittot visar leveransveckan men inte bryttiden. |
| 12 | R11 | Data | En avbokad första beställning påverkar `VALKOMMEN20` fel | Kund | Kunden förlorar välkomstrabatten, eller får använda den igen fast hen inte ska | 2 | 1 | 2 | Avbokade beställningar räknas inte som tidigare beställningar. Se R11 och F3 i testplanen för US-2. |
| 13 | R12 | Teknik | En upprepad avbokning svarar oväntat eller skickar ett nytt meddelande | Kund och klient | Kunden blir osäker på om pengarna har betalats tillbaka två gånger | 1 | 1 | 1 | Koden svarar 200 med status `AVBOKAD` och skickar inget nytt meddelande, men kravet säger inte vad svaret ska vara. |

## Testfall

Beställningen gäller leveransvecka 2026-W46, som börjar måndag 9 november. Bryttiden är söndag 8 november kl. 23.59. Om inget annat står är beställningen en vegokasse utan rabattkod, lagd onsdag 4 november. Kunden har då betalat 608,00 kr. Tiderna är svensk tid (se F1). Fall märkta **gräns** testar ett gränsvärde.

| Id | Risk | Indata | Förväntat resultat |
|---|---|---|---|
| T1 | R13 (AK1) | Avbokning onsdag 4 nov | 200, status `AVBOKAD`. 608,00 kr betalas tillbaka. Kunden får ett meddelande. |
| T2 | R8 (AK1) | Beställningen gjordes med `VALKOMMEN20` (kunden betalade 498,20 kr). Avbokning onsdag 4 nov. | 498,20 kr betalas tillbaka |
| T3 | R7 (AK1) | Plocklistan för 2026-W46 efter avbokningen i T1 | Beställningen finns inte med |
| T4 | R1 (AK1) gräns | Avbokning söndag 8 nov 23.58.59 | 200, status `AVBOKAD`, beloppet betalas tillbaka |
| T5 | R1 (AK1, AK2) gräns | Avbokning söndag 8 nov 23.59.00 | **OSÄKER** (F1). Resultatet bestäms inte förrän F1 är besvarad. |
| T6 | R1 (AK1, AK2) gräns | Avbokning söndag 8 nov 23.59.59 | **OSÄKER** (F1). Resultatet bestäms inte förrän F1 är besvarad. |
| T7 | R1 (AK2) gräns | Avbokning måndag 9 nov 00.00.00 | 409 `BRYTTID_PASSERAD`. Status fortfarande `BETALD`, ingen återbetalning. |
| T8 | R1 (AK2) | Avbokning måndag 9 nov 00.30 (vintertid) | 409 `BRYTTID_PASSERAD`, ingen återbetalning |
| T9 | R1 (AK2) | Vecka 2026-W24, avbokning måndag 8 juni 01.30 (sommartid) | 409 `BRYTTID_PASSERAD`, ingen återbetalning |
| T10 | R1 (AK2) | Avbokning onsdag 11 nov, alltså inne i leveransveckan | 409 `BRYTTID_PASSERAD`, ingen återbetalning |
| T11 | R12 (AK3) | Avbokning av en beställning som redan är avbokad, före bryttiden | Ingen ny återbetalning, status fortfarande `AVBOKAD`. **OSÄKER** (F2): svar och nytt meddelande? |
| T12 | R12 (AK3) | Avbokning av en beställning som redan är avbokad, efter bryttiden | Ingen ny återbetalning. **OSÄKER** (F2): 200 eller 409 `BRYTTID_PASSERAD`? |
| T13 | R2 (AK3) | Två avbokningar av samma beställning skickas samtidigt | Exakt en återbetalning. Status `AVBOKAD`. |
| T14 | R4 (AK1) | Betaltjänsten kan inte betala tillbaka | Status fortfarande `BETALD`, ingen avbokning utan återbetalning. **OSÄKER** (F3): vilken felkod? |
| T15 | R5 (AK1, AK3) | 1) Kunden avbokar. Betaltjänsten genomför återbetalningen, men svaret når aldrig Matkassen. 2) Kunden avbokar samma beställning igen. | Efter det första anropet kan beställningen inte återbetalas igen. Det andra avbokningsförsöket leder inte till någon ny återbetalning. Totalt betalas beloppet tillbaka exakt en gång. |
| T16 | R9 (AK1) | Aviseringstjänsten kastar ett fel vid avbokningen | Avbokningen hanteras enligt verksamhetens beslut. **OSÄKER** (F4): gäller avbokningen, och betalas beloppet tillbaka? |
| T17 | R6 | Aviseringstjänsten har kastat ett fel vid en avbokning. Därefter görs ett nytt anrop, t.ex. `GET /kassar`. | Det nya anropet får ett normalt svar: 200 med de tre kassarna. |
| T18 | R9 (AK1) | Avbokning onsdag 4 nov | Kunden får exakt ett meddelande om avbokningen |
| T19 | R3 (AK1) | Avbokning av en annan kunds beställning, utan inloggning | **OSÄKER** (F5): hur visar kunden vem hen är? |
| T20 | R13 | `DELETE /bestallningar/b-9999` (finns inte) | 404 `BESTALLNING_SAKNAS` |
| T21 | R11 | `VALKOMMEN20` på en ny beställning efter att kundens enda beställning är avbokad | **OSÄKER** (F6) |
| T22 | R10 | E2e: kvittot efter en betald beställning | **OSÄKER** (F7): ska kvittot visa sista tid för avbokning? |
| T23 | R13 (AK1) | E2e: kunden trycker på Avboka före bryttiden | Kvittot visar status Avbokad |
| T24 | R1 (AK2) | E2e: kunden trycker på Avboka efter bryttiden | Kunden ser "Det är för sent att ändra den här leveransveckan." |

## Frågor till verksamheten

1. **F1:** Gäller bryttiden svensk tid, inklusive sommartid? Vilken är den sista sekunden då kunden kan avboka: 23.58.59 (bryttiden är 23.59.00) eller 23.59.59 (hela minuten 23.59 räknas)? Svaret avgör T5 och T6. Samma fråga som F1 och F2 i testplanen för US-1.
2. **F2:** Vad ska kunden få för svar när hen avbokar en beställning som redan är avbokad: 200 med status `AVBOKAD`, eller ett fel? Ska ett nytt meddelande skickas?
3. **F3:** Vad ska hända när återbetalningen inte går igenom? Vilken felkod ska kunden få? Kontraktet har ingen. Ska kunden kunna försöka igen?
4. **F4:** Gäller avbokningen även om meddelandet inte kan skickas? Ska vi försöka skicka igen?
5. **F5:** Hur ska vi veta att den som avbokar är kunden själv? Samma fråga som F10 i testplanen för US-1.
6. **F6:** Får en kund som avbokat sin första beställning använda `VALKOMMEN20` igen? Samma fråga som F3 i testplanen för US-2.
7. **F7:** Ska kvittot visa sista tid för avbokning?

## Att börja med

Börja med testerna för de risker som har högst prio: R1 (T4–T10, T24), R6 (T17) och R2 (T13).

- T8, T9, T13, T15 och T17 kommer att gå röda med dagens kod.
- T19 (R3) kan inte skrivas klart förrän F5 är besvarad. T16 (R9) kan inte skrivas klart förrän F4 är besvarad.

R1 och R6 är samma fel som R1 och R2 i US-1. När de är rättade gäller rättningen både beställning och avbokning.
