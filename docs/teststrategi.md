# Teststrategi för Matkassen

## 1. Syfte och omfattning

Strategin bestämmer vad vi testar först i Matkassen och varför. Den bygger på de fyra granskade testplanerna:

- `docs/testplan-us1.md`: US-1 Lägga en beställning
- `docs/testplan-us2.md`: US-2 Pris, rabatt och frakt
- `docs/testplan-us3.md`: US-3 Registrera kund
- `docs/testplan-us4.md`: US-4 Avboka en beställning

Strategin omfattar API:et enligt `openapi.yaml` och webbgränssnittet som använder det.

Principer:

- **Riskbaserad prioritering.** Varje risk bedöms med sannolikhet (S) och konsekvens (K) på skalan 1–3. Riskvärde = S × K (1–9).
- **Förväntade resultat kommer från krav eller kontrakt.** Källorna är `krav/user-stories.md` och felkoderna i `openapi.yaml`. Vi räknar aldrig fram ett förväntat resultat med koden. När kraven inte räcker markeras testfallet `OSÄKER`, och frågan samlas i avsnitt 5.
- **Externa risker ändrar inte förväntade resultat** förrän det finns ett beslutat nytt krav. Ett exempel är momssatsen (US2-R14).
- **Bara syntetiska testdata.** Produktionsutdraget i `prod-utdrag/` används inte (se `docs/dataskydd.md`).
- **Testnivåer är inte bestämda ännu.** Kolumnen Nivå i avsnitt 3 fylls i efter föreläsning 2.

Referenser: risker och testfall har fått användarberättelsen framför sitt ursprungliga id, så `R1` i `testplan-us4.md` heter här `US4-R1`. Frågorna i avsnitt 5 heter `SF1`, `SF2` och så vidare, och varje fråga anger vilken fråga i planerna den kommer från.

## 2. Riskmatris

Matrisen tar med alla risker från de fyra planerna som har riskvärde 6 eller högre, 21 av totalt 53. Övriga risker finns i avsnitt 4.

**Prioriteringsordning:** högst riskvärde går först. Vid lika riskvärde går högst K först, och därefter id. Id sorteras först på användarberättelse och sedan på risknummer: US1-R1, US1-R2 … US2-R1 …

Kolumnen Grundfel visar risker som har samma orsak i flera användarberättelser (se 2.1).

| Prio | Id | Kategori | Risk: vad kan gå fel | Drabbar | Hur det märks | S | K | Värde | Grundfel | Källa |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | US1-R1 | Teknik | Bryttiden räknas som måndag 00:00 UTC i stället för söndag 23.59 svensk tid | Kund och kök | Beställningar tas emot upp till 1 h (vintertid) eller 2 h (sommartid) efter bryttiden. Kunden betalar för en kasse som kanske inte packas. | 3 | 3 | 9 | G1 | testplan-us1, R1 |
| 2 | US1-R2 | Teknik | Ett fel i aviseringstjänsten får hela servern att stanna | Alla kunder | API:et slutar svara för alla tills servern startas om | 3 | 3 | 9 | G2 | testplan-us1, R2 |
| 3 | US1-R5 | Användning | Webbformuläret registrerar en ny kund vid varje beställning | Kunder som beställer igen eller försöker igen | Andra beställningen stoppas med `EPOST_FINNS`. Ett nytt försök efter `BETALTJANST_SVARAR_INTE` stoppas på samma sätt. | 3 | 3 | 9 | – | testplan-us1, R5 |
| 4 | US1-R8 | Säkerhet | Vem som helst kan beställa i en annan kunds namn | Kund | Pengar dras från någon annans konto | 3 | 3 | 9 | G3 | testplan-us1, R8 |
| 5 | US2-R1 | Data | Momsen räknas som 12 % av beloppet, inte som momsdelen av ett pris inklusive moms | Kund och bokföring | Kvittot visar för hög moms, 72,96 kr i stället för 65,14 kr för en vegokasse med frakt. Momsredovisningen blir fel. | 3 | 3 | 9 | – | testplan-us2, R1 |
| 6 | US3-R2 | Teknik | Etiketten kraschar eller blir fel för namn som inte består av "förnamn efternamn" | Kund och packeri | 500 vid utskrift, eller ingen eller fel etikett, och kassen kan hamna fel | 3 | 3 | 9 | – | testplan-us3, R2 |
| 7 | US3-R7 | Säkerhet | Allergier och kontaktuppgifter kan läsas av vem som helst via `GET /kunder/{id}` | Kund | Hälsodata läcker, vilket bryter mot AK5 och sannolikt GDPR | 3 | 3 | 9 | G3 | testplan-us3, R7 |
| 8 | US4-R1 | Teknik | Bryttiden räknas som måndag 00:00 UTC i stället för söndag 23.59 svensk tid, vid avbokning | Kund och kök | Avbokning godtas upp till 1 h (vintertid) eller 2 h (sommartid) efter bryttiden. Kassen kan redan finnas på plocklistan när pengarna betalas tillbaka. | 3 | 3 | 9 | G1 | testplan-us4, R1 |
| 9 | US4-R3 | Säkerhet | Vem som helst kan avboka någon annans beställning | Kund | Kundens kasse uteblir utan att kunden har bett om det | 3 | 3 | 9 | G3 | testplan-us4, R3 |
| 10 | US4-R6 | Teknik | Ett fel i aviseringstjänsten vid avbokning får hela servern att stanna | Alla kunder | API:et slutar svara tills servern startas om | 3 | 3 | 9 | G2 | testplan-us4, R6 |
| 11 | US1-R4 | Data | Kunden debiteras två gånger, eller debiteras utan att få någon beställning | Kund | Dubbel dragning efter ett dubbelklick, eller dragning utan beställning | 2 | 3 | 6 | G4 (delvis) | testplan-us1, R4 |
| 12 | US2-R14 | Data (extern) | Momssatsen ändras utanför projektet, och kravets 12 % slutar gälla | Kund och bokföring | Fel moms på alla kvitton | 2 | 3 | 6 | – | testplan-us2, R14 |
| 13 | US3-R5 | Data | Gränsen för leveransområdet (10–19) blir fel | Kund och verksamhet | Kunder utanför området godkänns, eller kunder inom området avvisas | 2 | 3 | 6 | – | testplan-us3, R5 |
| 14 | US3-R11 | Teknik | Trasig eller oväntad JSON, t.ex. `allergier` som sträng, ger 500 eller tappar data utan att säga till | Klient och kund | Allergier försvinner, och kunden får fel kasse | 2 | 3 | 6 | – | testplan-us3, R11 |
| 15 | US4-R2 | Data | Två avbokningar samtidigt, t.ex. ett dubbelklick, ger två återbetalningar | Verksamhet | Kunden får tillbaka beloppet två gånger | 2 | 3 | 6 | G5 | testplan-us4, R2 |
| 16 | US4-R5 | Data | Återbetalningen går igenom men svaret försvinner, så beställningen står kvar som `BETALD` | Verksamhet och kök | Kassen packas fast pengarna är återbetalade, och en ny avbokning betalar tillbaka igen | 2 | 3 | 6 | G4 | testplan-us4, R5 |
| 17 | US2-R2 | Data | Fri frakt gäller först över 800 kr, inte vid exakt 800 kr | Kund | Två snabbkassar (800 kr) kostar 859 kr i stället för 800 kr | 3 | 2 | 6 | – | testplan-us2, R2 |
| 18 | US2-R4 | Säkerhet | `VALKOMMEN20` kan användas igen med ett nytt konto och en annan e-postadress | Verksamhet | 20 % rabatt på varje beställning | 3 | 2 | 6 | – | testplan-us2, R4 |
| 19 | US2-R8 | Användning | Kunden ser inte totalpris, rabatt och frakt förrän efter betalningen | Kund | Kunden betalar utan att veta summan | 3 | 2 | 6 | – | testplan-us2, R8 |
| 20 | US3-R1 | Teknik | Fel HTTP-status för `EPOST_FINNS` (kontraktet säger 409) | Klienter som läser status | Klienten tolkar svaret som felaktig indata i stället för att adressen redan finns | 3 | 2 | 6 | – | testplan-us3, R1 |
| 21 | US3-R4 | Data | Postnummer som skrivs med mellanslag (`114 55`) avvisas | Ny kund | Kunden får `OGILTIGT_POSTNUMMER` för ett postnummer som är rätt, och registreringen avbryts | 3 | 2 | 6 | – | testplan-us3, R4 |

### 2.1 Grundfel som återkommer i flera användarberättelser

Riskerna står kvar som egna rader, så att varje risk går att följa tillbaka till sin plan. Risker med samma grundfel räknas inte som oberoende fel. En rättning eller ett beslut om ett grundfel gäller alla risker som hör till det.

Ett grundfel är en gemensam **orsak**. Risker som bara har liknande följder, till exempel att båda rör betalningar, slås inte ihop. Grundorsakerna har hämtats från kolumnen Varför i respektive plan.

**Antal grundorsaker:** de 21 riskerna i matrisen har 17 grundorsaker.

- G1–G3 samlar sju risker i tre grundfel.
- G4 samlar US4-R5 och den ena delen av US1-R4.
- US1-R4 har en andra orsak, dubbelklicket, som inte delas med någon annan risk.
- G5 har bara en risk i matrisen. Den står ändå som grundfel eftersom samma orsak finns i US2-R5, utanför matrisen.
- De övriga elva riskerna har var sin orsak.

| Grundfel | Beskrivning | Risker i matrisen | Samband |
|---|---|---|---|
| G1 | Bryttiden räknas i UTC från måndag 00:00 i stället för söndag 23.59 svensk tid | US1-R1, US4-R1 | Samma regel (AK3 i US-1, AK2 i US-4) och samma beräkning i koden för beställning och avbokning. Gränstesterna i båda planerna testar samma gräns från två håll. US2-R3 (rabattkoder går ut vid midnatt UTC, värde 3, utanför matrisen) är samma typ av tidszonsfel men en annan regel. Frågan SF1 gäller alla tre. |
| G2 | Ett fel från aviseringstjänsten fångas inte | US1-R2, US4-R6 | Samma mekanism vid beställning och vid avbokning. Följden är densamma: servern stannar för alla. |
| G3 | Det finns ingen inloggning, och id:n går i följd | US1-R8, US3-R7, US4-R3 | En orsak med tre olika skador: beställa i någons namn, läsa någons uppgifter och avboka någons beställning. Frågan SF13 avgör alla tre. |
| G4 | **Förlorat svar från betaltjänsten.** Matkassen ändrar sin egen status först när svaret har kommit fram, och anropen saknar en idempotensnyckel. Om svaret försvinner vet Matkassen inte vad som hände hos betaltjänsten, och ett nytt försök kan inte kännas igen som en upprepning. | US1-R4 (delen "debiteras utan beställning"), US4-R5 | **Gemensamt:** samma orsak, ett förlorat svar efter en genomförd transaktion. **Skillnad:** i US1-R4 är pengarna dragna men ingen beställning finns, så det är kunden som förlorar. I US4-R5 är pengarna tillbaka men beställningen står kvar som `BETALD`, så kassen packas och en ny avbokning betalar tillbaka igen. Där förlorar verksamheten. |
| G5 | **Samtidiga anrop.** Matkassen kontrollerar ett villkor före anropet till betaltjänsten men uppdaterar statusen först efteråt. Två anrop samtidigt kan därför båda passera kontrollen. | US4-R2 | Felet uppstår även när betaltjänsten svarar korrekt, så det är en annan orsak än G4. Samma mönster finns i US2-R5 (`VALKOMMEN20` till två samtidiga första beställningar, värde 1, utanför matrisen). |

**Delarna av US1-R4 har olika orsaker.**

- Delen "debiteras utan beställning" hör till G4.
- Delen "dubbel dragning efter ett dubbelklick" har en egen orsak. Det är två separata anrop till Matkassen, inte samtidighet kring en beställning (G5) och inte ett förlorat svar (G4).
- Om ett dubbelklick ska ge en eller två beställningar är inte bestämt. Det är fråga SF9.

**Samband som inte är samma grundorsak.** US2-R4 och US3-R3 (värde 4, utanför matrisen) kan båda leda till att en person får flera kundkonton och använder `VALKOMMEN20` igen. Orsakerna skiljer sig åt:

- US3-R3 gäller hur e-postadresser jämförs, alltså versaler och mellanslag.
- US2-R4 gäller en helt annan e-postadress, och det kan ingen jämförelse av adresser fånga.

De två riskerna har därför inget gemensamt grundfel. Frågorna SF17 och SF27 hänger ihop.

## 3. Prioriterade testfall

Testfallen står i samma ordning som riskerna i matrisen. Indata och förväntat resultat är tagna från planerna. Hänvisningarna `SFn` pekar på avsnitt 5. Där står också vilken fråga i planen hänvisningen ersätter. Om inget annat står gäller tiderna svensk tid (se SF1).

Kolumnen Nivå lämnas tom tills testnivåerna har gåtts igenom efter föreläsning 2.

US2-R14 har inget testfall. Se avsnitt 4.

| Id | Risk | Nivå | Indata | Förväntat resultat |
|---|---|---|---|---|
| US1-T7 | US1-R1 | – | Beställning till 2026-W46, söndag 8 nov 23.58 | 201, status `BETALD` |
| US1-T8 | US1-R1 | – | Beställning till 2026-W46, söndag 8 nov 23.59.30 | **OSÄKER** (SF2) |
| US1-T9 | US1-R1 | – | Beställning till 2026-W46, måndag 9 nov 00.00 | 409 `BRYTTID_PASSERAD` |
| US1-T10 | US1-R1 | – | Beställning till 2026-W46, måndag 9 nov 00.30 (vintertid) | 409 `BRYTTID_PASSERAD` |
| US1-T11 | US1-R1 | – | Beställning till 2026-W24, måndag 8 juni 01.30 (sommartid) | 409 `BRYTTID_PASSERAD` |
| US1-T12 | US1-R1 | – | Beställning till 2026-W46, onsdag 11 nov, alltså inne i leveransveckan | 409 `BRYTTID_PASSERAD` |
| US1-T24 | US1-R2 | – | Aviseringstjänsten kastar ett fel vid en beställning | **OSÄKER** (SF12) om beställningen ska gälla. Oavsett svar ska nästa anrop till API:et få ett svar. Den delen är ett **härlett robusthetskrav**, inte ett direkt krav i krav eller kontrakt (SF32). |
| US1-T22 | US1-R5 | – | En kund som redan har beställt beställer igen via webben | En ny betald beställning |
| US1-T23 | US1-R5 | – | Betaltjänsten svarar inte första gången, och kunden försöker igen via webben | Andra försöket ger en betald beställning |
| US1-T26 | US1-R8 | – | Beställning med en annan kunds `kundId`, utan inloggning | **OSÄKER** (SF13) |
| US2-T9 | US2-R1 | – | 1 vegokasse, ingen rabattkod | Att betala 608,00 kr, varav moms 65,14 kr |
| US2-T10 | US2-R1 | – | 2 snabbkassar, ingen rabattkod | Att betala 800,00 kr, varav moms 85,71 kr |
| US2-T11 | US2-R1 | – | 1 vegokasse och `VALKOMMEN20`, kundens första beställning | Delsumma 549,00 kr, rabatt 109,80 kr, frakt 59,00 kr, att betala 498,20 kr, varav moms 53,38 kr |
| US3-T25 | US3-R2 | – | Namn `Anna Svensson`, postnummer `11455` | Etiketten blir `A. SVENSSON, 11455` |
| US3-T26 | US3-R2 | – | Namn `Åsa Öberg`, postnummer `12630` | Etiketten blir `Å. ÖBERG, 12630` |
| US3-T28 | US3-R2 | – | Namn `Cher` (ett ord), postnummer `11455` | **OSÄKER** (SF29). Etiketten får i alla fall inte krascha. |
| US3-T29 | US3-R2 | – | Namn `Anna af Klint` | **OSÄKER** (SF29): `A. KLINT` eller `A. AF KLINT`? |
| US3-T24 | US3-R7 | – | `GET /kunder/{id}` utan inloggning, för en kund med allergier | **OSÄKER** (SF13, SF31). Enligt AK5 ska allergierna bara användas för packningen. |
| US4-T4 | US4-R1 | – | Avbokning söndag 8 nov 23.58.59 | 200, status `AVBOKAD`, beloppet betalas tillbaka |
| US4-T5 | US4-R1 | – | Avbokning söndag 8 nov 23.59.00 | **OSÄKER** (SF2). Resultatet bestäms inte förrän SF2 är besvarad. |
| US4-T6 | US4-R1 | – | Avbokning söndag 8 nov 23.59.59 | **OSÄKER** (SF2). Resultatet bestäms inte förrän SF2 är besvarad. |
| US4-T7 | US4-R1 | – | Avbokning måndag 9 nov 00.00.00 | 409 `BRYTTID_PASSERAD`. Status fortfarande `BETALD`, ingen återbetalning. |
| US4-T8 | US4-R1 | – | Avbokning måndag 9 nov 00.30 (vintertid) | 409 `BRYTTID_PASSERAD`, ingen återbetalning |
| US4-T9 | US4-R1 | – | Vecka 2026-W24, avbokning måndag 8 juni 01.30 (sommartid) | 409 `BRYTTID_PASSERAD`, ingen återbetalning |
| US4-T10 | US4-R1 | – | Avbokning onsdag 11 nov, alltså inne i leveransveckan | 409 `BRYTTID_PASSERAD`, ingen återbetalning |
| US4-T19 | US4-R3 | – | Avbokning av en annan kunds beställning, utan inloggning | **OSÄKER** (SF13) |
| US4-T17 | US4-R6 | – | Aviseringstjänsten har kastat ett fel vid en avbokning. Därefter görs ett nytt anrop, `GET /kassar`. | Det nya anropet får ett normalt svar: 200 med de tre kassarna. **Härlett robusthetskrav**, inte ett direkt krav i krav eller kontrakt (SF32). |
| US1-T18 | US1-R4 | – | Betaltjänsten svarar med fel vid en beställning | 502 `BETALTJANST_SVARAR_INTE`. Ingen beställning skapas, och ingen finns i plocklistan för veckan. |
| US1-T20 | US1-R4 | – | Betaltjänsten debiterar, men svaret försvinner | **OSÄKER** (SF8): ska debiteringen återföras? |
| US1-T21 | US1-R4 | – | Samma beställning skickas två gånger direkt efter varandra | **OSÄKER** (SF9): en eller två beställningar? |
| US3-T12 | US3-R5 | – | Postnummer `09999` | 400 `UTANFOR_LEVERANSOMRADE` |
| US3-T13 | US3-R5 | – | Postnummer `10000` | 201, kunden skapas |
| US3-T14 | US3-R5 | – | Postnummer `19999` | 201, kunden skapas |
| US3-T15 | US3-R5 | – | Postnummer `20000` | 400 `UTANFOR_LEVERANSOMRADE` |
| US3-T21 | US3-R11 | – | Allergier `["nötter","gluten"]` | Kunden skapas, och allergierna sparas för packningen |
| US3-T23 | US3-R11 | – | Allergier `"nötter"` (en sträng, inte en lista) | **OSÄKER** (SF28): ska det avvisas eller tolkas? |
| US4-T13 | US4-R2 | – | Två avbokningar av samma beställning skickas samtidigt | Exakt en återbetalning. Status `AVBOKAD`. |
| US4-T15 | US4-R5 | – | 1) Kunden avbokar. Betaltjänsten genomför återbetalningen, men svaret når aldrig Matkassen. 2) Kunden avbokar samma beställning igen. | Efter det första anropet kan beställningen inte återbetalas igen. Det andra avbokningsförsöket leder inte till någon ny återbetalning. Totalt betalas beloppet tillbaka exakt en gång. |
| US2-T5 | US2-R2 | – | 2 snabbkassar, ingen rabattkod (exakt 800 kr) | Frakt 0,00 kr, att betala 800,00 kr |
| US2-T6 | US2-R2 | – | 1 familjekasse, ingen rabattkod (699 kr) | Frakt 59,00 kr, att betala 758,00 kr |
| US2-T15 | US2-R4 | – | `VALKOMMEN20` när kunden har en tidigare betald beställning | 400 `RABATTKOD_BARA_FORSTA` |
| US2-T17 | US2-R4 | – | Samma person och adress, ny e-postadress och nytt konto, `VALKOMMEN20` | **OSÄKER** (SF17) |
| US2-T27 | US2-R8 | – | Kunden har fyllt i formuläret men inte betalat | **OSÄKER** (SF20). Storyn säger att kunden ska se vad beställningen kostar innan betalningen. |
| US3-T16 | US3-R1 | – | Registrering med samma e-postadress som en befintlig kund | 409 `EPOST_FINNS` (enligt `openapi.yaml`) |
| US3-T11 | US3-R4 | – | Postnummer `114 55` | **OSÄKER** (SF26) |

Sammanlagt 45 testfall: 13 från US-1, 8 från US-2, 13 från US-3 och 11 från US-4. 15 av dem är markerade `OSÄKER` och kan inte skrivas klart förrän verksamheten har svarat. För US1-T24 gäller det bara den del som handlar om beställningen. Den andra delen, att servern ska fortsätta svara, är ett härlett robusthetskrav (SF32). Den kan testas redan nu, men verksamheten behöver bekräfta kravet.

## 4. Det vi inte testar, och varför

Avgränsningarna bygger på riskvärdet och på det som står i testplanerna. Testfallen finns kvar i respektive plan och kan tas med i en senare omgång.

**1. US2-R14, momssatsen ändras utanför projektet (värde 6).** Risken finns i matrisen men har inget testfall. Testplanen för US-2 slår fast att testerna följer kravets 12 % tills ett nytt krav är beslutat. Ett test kan inte avgöra vilken sats som gäller i verkligheten. Risken bevakas genom SF21.

**2. Risker med riskvärde 1–2 testas inte i den här omgången.** Antingen är både sannolikheten och konsekvensen låg, eller så är konsekvensen bara 1. Det gäller 14 risker:

| Värde | Risker |
|---|---|
| 2 | US1-R7, US1-R9, US1-R11, US1-R12, US2-R6, US2-R7, US2-R9, US2-R10, US2-R11, US2-R13, US4-R10, US4-R11 |
| 1 | US2-R5, US4-R12 |

**3. Risker med riskvärde 3–4 prioriteras inte i den här omgången.** Det gäller 18 risker. De ligger under gränsen för matrisen. Sju av dem har värde 3 med konsekvens 3, och de behandlas i punkt 4.

| Värde | Risker |
|---|---|
| 4 | US1-R3, US1-R6, US1-R10, US3-R3, US3-R10, US3-R12, US4-R4, US4-R9 |
| 3 | US1-R13, US2-R3, US2-R12, US3-R6, US3-R8, US3-R9, US3-R13, US4-R7, US4-R8, US4-R13 |

**4. Sju risker har riskvärde 3 men konsekvens 3.** Testplanerna säger att fyra av dem redan är testade. Den 15 december 2026 granskades de befintliga testerna i `tests/` mot planernas testfall.

Granskningen:
- `npm test` kördes: 15 av 15 enhets- och integrationstester gick igenom.
- E2e-testerna kunde inte köras, eftersom Playwrights webbläsare inte är installerad i miljön. Det de testar har bara bedömts genom att läsa koden.

Täckningen räknas bara som styrkt när ett test kontrollerar det som risken handlar om, inte bara att huvudflödet fungerar.

| Risk | Befintliga tester | Vad de kontrollerar | Vad de inte kontrollerar | Bedömning |
|---|---|---|---|---|
| US3-R13: en kund med giltiga uppgifter kan inte registrera sig | Integrationstestet "POST /kunder skapar en kund" och enhetstestet "en ny kund får ett kundnummer". Båda gick igenom. | Giltiga uppgifter ger 201 och ett kundnummer, alltså US3-T1. | – | **Täckt** |
| US1-R13: en giltig beställning avvisas | Integrationstestet "POST /bestallningar skapar en betald beställning" (gick igenom) och e2e-testet "en kund kan beställa en kasse och får ett kvitto" (inte kört) | En giltig beställning (2 vegokassar) ger 201 och status `BETALD` | Att kunden får ett meddelande med leveransdagen (AK1, US1-T1). Gränsen antal 3 (US1-T2). | **Delvis täckt, inte styrkt** |
| US4-R13: en giltig avbokning avvisas | Bara e2e-testet "en beställning går att avboka" (inte kört) | Kvittot visar status Avbokad | Återbetalningen och meddelandet (AK1, US4-T1). Det finns inget enhets- eller integrationstest för avbokning. | **Inte styrkt** |
| US2-R12: fel kassepris eller delsumma | Enhetstestet "två vegokassar kostar 1 098 kr" (gick igenom) och e2e-testerna i `pris.spec.ts` (inte körda) | Delsumman för vegokassen. I e2e dessutom delsumman för alla tre kassarna. | Priserna i `GET /kassar` (US2-T4). Integrationstestet kontrollerar bara att listan har tre kassar. Delsummorna för snabbkassen och familjekassen finns bara i e2e-tester som inte har körts. | **Delvis täckt, inte styrkt** |

Bara US3-R13 räknas alltså som täckt. Övriga sex risker med riskvärde 3 och konsekvens 3 är **inte** styrkt täckta och ska tas med först i nästa omgång:

- US1-R13: en giltig beställning avvisas, till exempel US1-T1 med meddelandet
- US2-R12: fel kassepris eller delsumma, till exempel US2-T1–T4 utanför e2e
- US3-R6: kundnummer krockar
- US4-R7: en avbokad beställning finns kvar på plocklistan
- US4-R8: fel belopp betalas tillbaka
- US4-R13: en giltig avbokning avvisas, till exempel US4-T1

Sammanlagt 53 risker: 21 i matrisen, 14 med värde 1–2 och 18 med värde 3–4.

## 5. Frågor till verksamheten

Alla 32 frågor är **OBESVARADE**. Frågor som är identiska eller tydligt överlappar är sammanslagna, och kolumnen Källa visar vilka frågor i planerna de ersätter. Inga svar är antagna.

| Id | Fråga | Källa | Påverkar testfall | Status |
|---|---|---|---|---|
| **Tid och bryttid** | | | | |
| SF1 | Gäller tidsgränserna svensk tid, inklusive sommartid? Det gäller både bryttiden och rabattkodernas sista giltiga dag. | US1-F1, US2-F1, US4-F1 (tidszon) | US1-T7–T12 och US4-T4–T10 (i båda planerna gäller rubrikens "svensk tid (se F1)" alla tider), US2-T20, US2-T22 | **OBESVARAD** |
| SF2 | Vilken är den sista sekunden då kunden kan beställa eller avboka: 23.58.59 (bryttiden är 23.59.00) eller 23.59.59 (hela minuten 23.59 räknas)? | US1-F2, US4-F1 (sista sekunden) | US1-T8, US4-T5, US4-T6 | **OBESVARAD** |
| **Beställning** | | | | |
| SF3 | Vilka veckor går att beställa till? Bara de tre som `/leveransveckor` visar, eller alla veckor framåt? | US1-F3 | US1-T14 | **OBESVARAD** |
| SF4 | Ska ett antal som inte är ett heltal (2,5, `"2"`, ett saknat fält) avvisas med `OGILTIGT_ANTAL`? | US1-F4 | US1-T6 | **OBESVARAD** |
| SF5 | När en beställning eller registrering har flera fel, ska kunden få alla fel eller bara ett? I så fall vilket först? | US1-F11, US3-F5 | US1-T28, US1-T29, US3-T20 | **OBESVARAD** |
| SF6 | Räcker "tisdag vecka 46" som leveransdag i meddelandet, eller ska datumet stå med? | US1-F9 | US1-T25 | **OBESVARAD** |
| **Betalning och återbetalning** | | | | |
| SF7 | Hur länge ska vi vänta på betaltjänsten innan kunden får `BETALTJANST_SVARAR_INTE`? | US1-F5 | US1-T19 | **OBESVARAD** |
| SF8 | Om pengarna har dragits men svaret från betaltjänsten försvann, ska dragningen återföras, eller ska beställningen skapas? | US1-F6 | US1-T20 | **OBESVARAD** |
| SF9 | Ska samma beställning som skickas två gånger direkt efter varandra bli en beställning eller två? | US1-F7 | US1-T21 | **OBESVARAD** |
| SF10 | Vad ska hända när återbetalningen inte går igenom? Vilken felkod ska kunden få? Kontraktet har ingen. Ska kunden kunna försöka igen? | US4-F3 | US4-T14 | **OBESVARAD** |
| SF11 | Vad ska kunden få för svar när hen avbokar en beställning som redan är avbokad: 200 med status `AVBOKAD`, eller ett fel? Ska ett nytt meddelande skickas? | US4-F2 | US4-T11, US4-T12 | **OBESVARAD** |
| **Avisering** | | | | |
| SF12 | Gäller beställningen eller avbokningen även om meddelandet till kunden inte kan skickas? Ska vi försöka skicka igen? | US1-F8, US4-F4 | US1-T24, US4-T16 | **OBESVARAD** |
| SF32 | Ska det finnas ett uttalat krav på att ett fel i en extern tjänst, t.ex. aviseringstjänsten, inte får påverka API:ets förmåga att svara på andra anrop? Varken kraven eller `openapi.yaml` säger något om det. | Ny i strategin | US1-T24, US4-T17 | **OBESVARAD** |
| **Säkerhet och dataskydd** | | | | |
| SF13 | Hur ska vi veta att den som beställer, avbokar eller läser kunduppgifter är kunden själv? Behövs inloggning? Vem får se en kunds allergier och kontaktuppgifter? | US1-F10, US3-F7, US4-F5 | US1-T26, US3-T24, US4-T19 | **OBESVARAD** |
| SF14 | Är det acceptabelt att registreringen avslöjar att en e-postadress redan är kund, eller ska svaret vara neutralt? | US3-F10 | US3-T34 | **OBESVARAD** |
| SF31 | **OSÄKER, motsägelse mellan krav och kontrakt.** Enligt US-3 AK5 används allergier bara för att packa kassen. Men enligt kontraktet innehåller `Kund`, som `GET /kunder/{id}` och `POST /kunder` svarar med, fältet `allergier`. Vilket gäller? | Ny i strategin | US3-T24 | **OBESVARAD** |
| **Pris, rabatt och moms** | | | | |
| SF15 | Hur avrundas ett exakt halvt öre: uppåt, eller till närmaste jämna öre? | US2-F2 | US2-T12 | **OBESVARAD** |
| SF16 | Räknas en avbokad beställning som en "tidigare betald beställning" när `VALKOMMEN20` prövas? | US2-F3, US4-F6 | US2-T16, US4-T21 | **OBESVARAD** |
| SF17 | Ska `VALKOMMEN20` spärras för en person som skapar ett nytt konto, till exempel med samma namn och adress? Hänger ihop med SF27. | US2-F4 | US2-T17 | **OBESVARAD** |
| SF18 | Vad ska hända om kunden anger två rabattkoder, och vilken felkod ska kunden få? Kontraktet har ingen. | US2-F5 | US2-T24 | **OBESVARAD** |
| SF19 | Ska rabattkoder godtas oavsett versaler och med mellanslag runt? Räknas en tom kod som ingen kod? | US2-F6 | US2-T25 | **OBESVARAD** |
| SF20 | Ska kunden se delsumma, rabatt, frakt och att betala innan hen betalar, som storyn säger? Kontraktet har inget anrop för det. | US2-F7 | US2-T27 | **OBESVARAD** |
| SF21 | Ska 12 % moms gälla även framöver, om matmomsen sänks? Svaret ändrar inte testernas förväntade resultat förrän det finns ett beslutat nytt krav. | US2-F8 | Inga (US2-R14) | **OBESVARAD** |
| SF22 | Har frakten i verkligheten samma momssats som kassarna? Testerna följer AK6 och räknar 12 % på hela beloppet att betala. | US2-F9 | Inga | **OBESVARAD** |
| SF23 | Ska kvittot visa sista tid för avbokning? | US4-F7 | US4-T22 | **OBESVARAD** |
| **Kundregistrering** | | | | |
| SF24 | Räknas ett namn som bara består av blanksteg som att namnet saknas? Ska blanksteg i början och slutet tas bort? | US3-F1 | US3-T5 | **OBESVARAD** |
| SF25 | Vilka e-postadresser räknas som giltiga? Måste domänen innehålla en punkt? Får adressen innehålla mellanslag? | US3-F2 | US3-T7 | **OBESVARAD** |
| SF26 | Ska postnummer med mellanslag (`114 55`) godkännas och sparas utan mellanslaget? | US3-F3 | US3-T11 | **OBESVARAD** |
| SF27 | Räknas `Anna@Example.com` och `anna@example.com` som samma adress? Och adresser som bara skiljer sig i blanksteg i början och slutet? Hänger ihop med SF17. | US3-F4 | US3-T17, US3-T18 | **OBESVARAD** |
| SF28 | I vilket format anges allergier: fri text, en lista eller fasta val? Vad ska hända med felaktigt format? | US3-F6 | US3-T23 | **OBESVARAD** |
| SF29 | Hur ska etiketten se ut när kunden bara har ett namn, eller ett efternamn i flera ord (`af Klint`, `Garcia Lopez`)? | US3-F8 | US3-T28, US3-T29 | **OBESVARAD** |
| SF30 | Ska `OGILTIG_JSON` in i kontraktet? | US3-F9 | US3-T31 | **OBESVARAD** |

De 37 frågorna i planerna (11 + 9 + 10 + 7) har blivit 30 frågor (SF1–SF30), och strategin har lagt till två nya (SF31 och SF32). Det blir 32 öppna frågor. US4-F1 är delad mellan SF1 och SF2.

Sammanslagningarna:

| Fråga | Ersätter |
|---|---|
| SF1 | US1-F1, US2-F1 och tidszonsdelen av US4-F1 |
| SF2 | US1-F2 och sekunddelen av US4-F1 |
| SF5 | US1-F11 och US3-F5 |
| SF12 | US1-F8 och US4-F4 |
| SF13 | US1-F10, US3-F7 och US4-F5 |
| SF16 | US2-F3 och US4-F6 |

Övriga 24 frågor motsvarar en fråga var i planerna.

## 6. Spårbarhet och kvalitet

| Kontroll | Resultat |
|---|---|
| Varje prioriterat testfall hänvisar till en risk i matrisen | Uppfyllt. Alla 45 testfall i avsnitt 3 hänvisar till en risk i avsnitt 2. Alla risker i matrisen utom US2-R14 har minst ett testfall, och US2-R14 förklaras i avsnitt 4. |
| Varje risk beskriver vad som kan gå fel, vem som drabbas och hur det märks | Uppfyllt. Matrisen har en egen kolumn för varje del, med texten från planerna. |
| Riskvärden och prioriteringsordning | Uppfyllt. Värde = S × K för alla 21 rader. Ordningen följer värde (fallande), K (fallande) och id. |
| Förväntade resultat bygger på krav eller kontrakt, inte på koden | Uppfyllt, med förbehållen i 6.1. Robusthetskravet i US1-T24 och US4-T17 är härlett och markerat så (SF32). |
| Samma grundfel räknas inte som oberoende fel | Uppfyllt. G1–G5 i 2.1 visar sambanden: 21 risker har 17 grundorsaker. G4 och G5 skiljer på förlorat svar och samtidighet, och US1-R4 har två orsaker. US2-R4 och US3-R3 har inget gemensamt grundfel. |
| Alla 53 risker är redovisade | Uppfyllt: 21 i matrisen, 14 med värde 1–2 och 18 med värde 3–4 i avsnitt 4. Riskvärdena i avsnitt 4 är kontrollerade mot planerna. |
| Testfalls-id och riskreferenser motsvarar planerna | Uppfyllt. Alla 45 testfall finns med samma id i sin plan, och varje riskreferens finns bland testfallets risker i planen. OSÄKER finns på samma 15 testfall som i planerna. |
| Frågornas referenser till US-1–US-4 | Uppfyllt. Alla 37 frågor i planerna finns med i en SF-fråga. Testfallen under varje fråga stämmer med planernas hänvisningar. |
| Påståenden om befintlig testtäckning | Granskat. Bara US3-R13 är styrkt täckt (se avsnitt 4, punkt 4). |

### 6.1 Förväntade resultat som bygger på slutsatser och inte på ordagranna krav

- **US1-T24 och US4-T17**, att API:et ska fortsätta svara efter ett fel i aviseringstjänsten. Det är ett **härlett robusthetskrav**.
  - Varken `krav/user-stories.md` eller `openapi.yaml` säger något om tillgänglighet eller om vad som händer när en extern tjänst fallerar.
  - Kontraktet beskriver bara vilka svar varje anrop kan ge. Kravet bygger på att ett fel som drabbar en kund inte rimligen får hindra andra anrop.
  - Kravet bygger inte på hur koden beter sig, men det behöver bekräftas av verksamheten (SF32).
- **US4-T7**, "Status fortfarande `BETALD`": slutsatsen kommer av AK1 och AK2 i US-4. En avbokning som avvisas med `BRYTTID_PASSERAD` kan inte ha gett status `AVBOKAD`.
- **US2-T9–T11**, momsbeloppen: de är räknade med kravets regel, "inklusive 12 % moms" (momsdel = belopp × 12/112), avrundat enligt AK7. De är inte räknade med koden.

### 6.2 Oklarheter som upptäcktes under sammanställningen

Testplanerna har inte ändrats. Oklarheterna behöver rättas i respektive plan eller besvaras av verksamheten.

1. **Olika noggrannhet vid samma gräns.**
   - US-1 testar bryttiden med 23.58, 23.59.30 och 00.00 (US1-T7–T9).
   - US-4 testar samma gräns på sekunden: 23.58.59, 23.59.00, 23.59.59 och 00.00.00 (US4-T4–T7).
   - Båda gäller grundfel G1, så US-1 bör följa US-4.
2. **Motsägelse mellan krav och kontrakt om allergier** (SF31). Kontraktets `Kund` innehåller `allergier`, medan US-3 AK5 begränsar vad uppgiften får användas till. US3-T24 är därför `OSÄKER`.
3. **Felkoder som saknas i kontraktet.**
   - Misslyckad återbetalning (SF10)
   - Två rabattkoder (SF18)
   - Trasig JSON, `OGILTIG_JSON` (SF30)
4. **Storyn i US-2 och kontraktet säger olika saker.** Enligt storyn ska kunden se kostnaden innan betalningen, men kontraktet har inget anrop för att räkna ut priset före en beställning (SF20).
5. **Planerna för US-1 och US-3 hänvisar till sina egna id:n i "Att börja med", och de stämmer inte alltid med den nya prioriteringen.**
   - US-3-planen pekar ut T16 och T28 som de första testerna. De hör till US3-R1 (prio 20) och US3-R2 (prio 6).
   - Enligt strategin ska US3-R2 och US3-R7 komma först bland US-3:s risker.
6. **Formfel.** Frågelistorna i testplanerna för US-1 och US-3 är punktlistor, medan US-2 och US-4 har numrerade listor. Det påverkar inte innehållet.

### 6.3 Befintliga tester som planerna pekar ut

Testplanerna pekar ut några av dagens tester som inte kan hitta fel. De ska ses över när testnivåerna bestäms:

- `tests/e2e/pris.spec.ts`, "momsen visas på kvittot": testet förväntar sig 72,96 kr, men enligt kravet ska det vara 65,14 kr (US2-R1).
- `tests/enhet/pris.test.ts`:
  - "momsen räknas på beloppet" räknar ut det förväntade värdet med samma formel som koden.
  - "noll kassar går inte att beställa" går igenom även om inget fel kastas.
- `tests/enhet/bestallningar.test.ts` testar bara sin egen mock och aldrig `Bestallningar`.
