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
- **Välj den lägsta testnivå där felet blir synligt.** Kolumnen Nivå i avsnitt 3 anger nivån för varje testfall:
  - **Enhet:** regler, beräkningar och gränsvärden.
  - **Integration:** API-kontrakt, HTTP-statuskoder och samspel mellan komponenter.
  - **E2E:** kompletta användarflöden.

Referenser: risker och testfall har fått användarberättelsen framför sitt ursprungliga id, så `R1` i `testplan-us4.md` heter här `US4-R1`. Frågorna i avsnitt 5 heter `SF1`, `SF2` och så vidare, och varje fråga anger vilken fråga i planerna den kommer från.

## 2. Riskmatris

Matrisen tar med alla risker från de fyra planerna som har riskvärde 6 eller högre, 21 av totalt 53. Övriga risker finns i avsnitt 4.

**Prioriteringsordning:** högst riskvärde går först. Vid lika riskvärde går högst K först, och därefter id. Id sorteras först på användarberättelse och sedan på risknummer: US1-R1, US1-R2 … US2-R1 …

Kolumnen Grundfel visar risker som har samma orsak i flera användarberättelser (se 2.1).

**Kolumnen Ursprung** visar vem som tog upp risken:
- **Agenten** betyder att agenten tog fram risken vid testplaneringen den 15 december 2026 ur kraven, kontraktet och koden. Planerna skapades i den sessionen (`sessionslogg/2026-12-15.md`).
- **Incident** betyder att risken har inträffat i drift och rapporterats av verksamheten. Det gäller bara US1-R1 (`docs/incident.md`).
- **Ingen risk är belagd som framförd av verksamheten** före incidenten. Det finns inget underlag i repot för det. Frågorna till verksamheten i avsnitt 5 är obesvarade.
- Riskerna utgår från verksamhetens krav i `krav/user-stories.md`, men kraven pekar inte själva ut några risker.

Se 2.2 för hur riskerna har prövats på nytt efter incidenten.

| Prio | Id | Kategori | Risk: vad kan gå fel | Drabbar | Hur det märks | S | K | Värde | Grundfel | Källa | Ursprung |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | US1-R1 | Teknik | Bryttiden räknas som måndag 00:00 UTC i stället för söndag 23.59 svensk tid | Kund och kök | Beställningar tas emot upp till 1 h (vintertid) eller 2 h (sommartid) efter bryttiden. Kunden betalar för en kasse som kanske inte packas. | 3 | 3 | 9 | G1 | testplan-us1, R1 | Agenten och incident: agenten 15 dec. Inträffade i drift natten mot 9 nov 2026 (incident v46, larm från kundtjänst), kopplad till risken 16 dec. |
| 2 | US1-R2 | Teknik | Ett fel i aviseringstjänsten får hela servern att stanna | Alla kunder | API:et slutar svara för alla tills servern startas om | 3 | 3 | 9 | G2 | testplan-us1, R2 | Agenten |
| 3 | US1-R5 | Användning | Webbformuläret registrerar en ny kund vid varje beställning | Kunder som beställer igen eller försöker igen | Andra beställningen stoppas med `EPOST_FINNS`. Ett nytt försök efter `BETALTJANST_SVARAR_INTE` stoppas på samma sätt. | 3 | 3 | 9 | – | testplan-us1, R5 | Agenten |
| 4 | US1-R8 | Säkerhet | Vem som helst kan beställa i en annan kunds namn | Kund | Pengar dras från någon annans konto | 3 | 3 | 9 | G3 | testplan-us1, R8 | Agenten |
| 5 | US2-R1 | Data | Momsen räknas som 12 % av beloppet, inte som momsdelen av ett pris inklusive moms | Kund och bokföring | Kvittot visar för hög moms, 72,96 kr i stället för 65,14 kr för en vegokasse med frakt. Momsredovisningen blir fel. | 3 | 3 | 9 | – | testplan-us2, R1 | Agenten |
| 6 | US3-R2 | Teknik | Etiketten kraschar eller blir fel för namn som inte består av "förnamn efternamn" | Kund och packeri | 500 vid utskrift, eller ingen eller fel etikett, och kassen kan hamna fel | 3 | 3 | 9 | – | testplan-us3, R2 | Agenten |
| 7 | US3-R7 | Säkerhet | Allergier och kontaktuppgifter kan läsas av vem som helst via `GET /kunder/{id}` | Kund | Hälsodata läcker, vilket bryter mot AK5 och sannolikt GDPR | 3 | 3 | 9 | G3 | testplan-us3, R7 | Agenten |
| 8 | US4-R1 | Teknik | Bryttiden räknas som måndag 00:00 UTC i stället för söndag 23.59 svensk tid, vid avbokning | Kund och kök | Avbokning godtas upp till 1 h (vintertid) eller 2 h (sommartid) efter bryttiden. Kassen kan redan finnas på plocklistan när pengarna betalas tillbaka. | 3 | 3 | 9 | G1 | testplan-us4, R1 | Agenten. Samma grundfel (G1) som incidenten, men incidenten gällde beställning. Avbokning efter bryttid är inte observerad i drift. |
| 9 | US4-R3 | Säkerhet | Vem som helst kan avboka någon annans beställning | Kund | Kundens kasse uteblir utan att kunden har bett om det | 3 | 3 | 9 | G3 | testplan-us4, R3 | Agenten |
| 10 | US4-R6 | Teknik | Ett fel i aviseringstjänsten vid avbokning får hela servern att stanna | Alla kunder | API:et slutar svara tills servern startas om | 3 | 3 | 9 | G2 | testplan-us4, R6 | Agenten |
| 11 | US1-R4 | Data | Kunden debiteras två gånger, eller debiteras utan att få någon beställning | Kund | Dubbel dragning efter ett dubbelklick, eller dragning utan beställning | 2 | 3 | 6 | G4 (delvis) | testplan-us1, R4 | Agenten |
| 12 | US2-R14 | Data (extern) | Momssatsen ändras utanför projektet, och kravets 12 % slutar gälla | Kund och bokföring | Fel moms på alla kvitton | 2 | 3 | 6 | – | testplan-us2, R14 | Agenten. Planen nämner ett regeringsförslag om sänkt matmoms, men källa saknas i repot. |
| 13 | US3-R5 | Data | Gränsen för leveransområdet (10–19) blir fel | Kund och verksamhet | Kunder utanför området godkänns, eller kunder inom området avvisas | 2 | 3 | 6 | – | testplan-us3, R5 | Agenten |
| 14 | US3-R11 | Teknik | Trasig eller oväntad JSON, t.ex. `allergier` som sträng, ger 500 eller tappar data utan att säga till | Klient och kund | Allergier försvinner, och kunden får fel kasse | 2 | 3 | 6 | – | testplan-us3, R11 | Agenten |
| 15 | US4-R2 | Data | Två avbokningar samtidigt, t.ex. ett dubbelklick, ger två återbetalningar | Verksamhet | Kunden får tillbaka beloppet två gånger | 2 | 3 | 6 | G5 | testplan-us4, R2 | Agenten |
| 16 | US4-R5 | Data | Återbetalningen går igenom men svaret försvinner, så beställningen står kvar som `BETALD` | Verksamhet och kök | Kassen packas fast pengarna är återbetalade, och en ny avbokning betalar tillbaka igen | 2 | 3 | 6 | G4 | testplan-us4, R5 | Agenten |
| 17 | US2-R2 | Data | Fri frakt gäller först över 800 kr, inte vid exakt 800 kr | Kund | Två snabbkassar (800 kr) kostar 859 kr i stället för 800 kr | 3 | 2 | 6 | – | testplan-us2, R2 | Agenten |
| 18 | US2-R4 | Säkerhet | `VALKOMMEN20` kan användas igen med ett nytt konto och en annan e-postadress | Verksamhet | 20 % rabatt på varje beställning | 3 | 2 | 6 | – | testplan-us2, R4 | Agenten |
| 19 | US2-R8 | Användning | Kunden ser inte totalpris, rabatt och frakt förrän efter betalningen | Kund | Kunden betalar utan att veta summan | 3 | 2 | 6 | – | testplan-us2, R8 | Agenten |
| 20 | US3-R1 | Teknik | Fel HTTP-status för `EPOST_FINNS` (kontraktet säger 409) | Klienter som läser status | Klienten tolkar svaret som felaktig indata i stället för att adressen redan finns | 3 | 2 | 6 | – | testplan-us3, R1 | Agenten |
| 21 | US3-R4 | Data | Postnummer som skrivs med mellanslag (`114 55`) avvisas | Ny kund | Kunden får `OGILTIGT_POSTNUMMER` för ett postnummer som är rätt, och registreringen avbryts | 3 | 2 | 6 | – | testplan-us3, R4 | Agenten |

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

### 2.2 Omprövning efter incidenten, 18 december 2026

US1-R1, US4-R1 och US2-R3 prövades på nytt mot det som `docs/incident.md` dokumenterar. Inget riskvärde ändrades. Underlaget räcker inte för att höja eller sänka någon av dem.

| Risk | S × K före | S × K efter | Underlag | Motivering |
|---|---|---|---|---|
| US1-R1, bryttiden i UTC vid beställning | 3 × 3 = 9 | 3 × 3 = 9, prio 1 | Incidenten natten mot 9 november 2026: sju kunder debiterades 7 916,00 kr för kassar som inte packades (`docs/incident.md`, avsnitt 1) | **K = 3 är bekräftad** av incidenten. **S = 3 står kvar:** rättningen finns på `main`, men enligt incidentrapporten finns inget underlag för att den är driftsatt. Värdet är redan det högsta möjliga. |
| US4-R1, bryttiden i UTC vid avbokning | 3 × 3 = 9 | 3 × 3 = 9, prio 8 | Samma grundfel (G1) och samma rättning som US1-R1 | Incidenten gällde inte avbokning. Det finns inget underlag för att ändra S eller K. |
| US2-R3, rabattkoder går ut vid midnatt UTC | 3 × 1 = 3 | 3 × 1 = 3, utanför matrisen | `docs/incident.md`, avsnitt 9 | **K = 1 står kvar:** den dokumenterade skadan är rabatt som inte skulle ha getts, en till två timmar efter sista giltiga dag, inte uteblivna kassar. Ingen användare har rapporterat felet, och om `SOMMAR15` användes efter sista dagen är okänt. **S = 3 står kvar:** felet är rättat i arbetskopian den 18 december men inte committat eller driftsatt. |

**US2-R3 testas trots värdet.** Testfallen US2-T19–T23 skrevs den 18 december i `tests/enhet/rabattkod-giltighet.test.ts`. Skälet var att felet har samma typ av orsak som incidenten, inte att riskvärdet ändrades. Incidentrapporten visar att det låga värdet var en av orsakerna till att testerna inte hade skrivits (`docs/incident.md`, avsnitt 9, "Fem varför").

**Öppen fråga till verksamheten:** om en risk med samma typ av orsak som en inträffad incident ska testas oavsett riskvärde. Det är inte beslutat.

## 3. Prioriterade testfall

Testfallen står i samma ordning som riskerna i matrisen. Indata och förväntat resultat är tagna från planerna. Hänvisningarna `SFn` pekar på avsnitt 5. Där står också vilken fråga i planen hänvisningen ersätter. Om inget annat står gäller tiderna svensk tid (se SF1).

**Kolumnen Nivå** följer principen att välja den lägsta nivå där felet blir synligt. Samma sak testas inte på flera nivåer utan ett särskilt skäl. Kolumnen **Skäl för nivå** förklarar valet för varje testfall. Skälen för de testfall som hänger ihop:

- **Bryttiden (grundfel G1).** Gränsvärdena testas en gång på enhetsnivå och gäller både beställning (US1-T7–T11) och avbokning (US4-T4–T9). Statuskoden 409 testas en gång per anrop på integrationsnivå: US1-T12 för `POST /bestallningar` och US4-T10 för `DELETE /bestallningar/{id}`. Båda använder onsdag i leveransveckan, som ger samma svar oavsett SF1.
- **US1-T24 och US4-T17** testar samma typ av fel, men aviseringen anropas från två olika ställen i koden.
- **US3-T15** testas på två nivåer. Enhetstestet prövar gränsen. Integrationstestet prövar att `POST /kunder` svarar 400 `UTANFOR_LEVERANSOMRADE`, och det behövs för att e2e-flöde 3 ska kunna representera felmeddelandena (se 3.1).

**"Preliminär"** betyder att nivån kan ändras när frågan som står inom parentes är besvarad. **"Fastställs"** betyder att nivån inte kan väljas förrän frågan är besvarad.

Nivån säger vilken nivå testfallet hör till. Den säger inte att testet finns. Avsnitt 3.0 visar vilka testfall som är implementerade.

| Nivå | Antal |
|---|---|
| Enhet | 27, varav en preliminär |
| Enhet + Integration | 1 |
| Integration | 12, varav fem preliminära |
| E2E | 2 |
| Fastställs | 3 |

Totalt 45.

US2-R14 har inget testfall. Se avsnitt 4.

| Id | Risk | Nivå | Indata | Förväntat resultat | Skäl för nivå |
|---|---|---|---|---|---|
| US1-T7 | US1-R1 | Enhet | Beställning till 2026-W46, söndag 8 nov 23.58 | 201, status `BETALD` | Bryttiden (G1) är tidslogik i `arForeBryttid`. Med en inskickad klocka kan gränsen och sommar- och vintertid prövas exakt, vilket inte går med den riktiga klockan i e2e. |
| US1-T8 | US1-R1 | Enhet | Beställning till 2026-W46, söndag 8 nov 23.59.30 | **OSÄKER** (SF2) | Bryttiden (G1) är tidslogik i `arForeBryttid`. Med en inskickad klocka kan gränsen och sommar- och vintertid prövas exakt, vilket inte går med den riktiga klockan i e2e. |
| US1-T9 | US1-R1 | Enhet | Beställning till 2026-W46, måndag 9 nov 00.00 | 409 `BRYTTID_PASSERAD` | Bryttiden (G1) är tidslogik i `arForeBryttid`. Med en inskickad klocka kan gränsen och sommar- och vintertid prövas exakt, vilket inte går med den riktiga klockan i e2e. |
| US1-T10 | US1-R1 | Enhet | Beställning till 2026-W46, måndag 9 nov 00.30 (vintertid) | 409 `BRYTTID_PASSERAD` | Bryttiden (G1) är tidslogik i `arForeBryttid`. Med en inskickad klocka kan gränsen och sommar- och vintertid prövas exakt, vilket inte går med den riktiga klockan i e2e. |
| US1-T11 | US1-R1 | Enhet | Beställning till 2026-W24, måndag 8 juni 01.30 (sommartid) | 409 `BRYTTID_PASSERAD` | Bryttiden (G1) är tidslogik i `arForeBryttid`. Med en inskickad klocka kan gränsen och sommar- och vintertid prövas exakt, vilket inte går med den riktiga klockan i e2e. |
| US1-T12 | US1-R1 | Integration | Beställning till 2026-W46, onsdag 11 nov, alltså inne i leveransveckan | 409 `BRYTTID_PASSERAD` | Kontrollerar att `POST /bestallningar` svarar 409 `BRYTTID_PASSERAD` enligt kontraktet. Gränsvärdena testas redan på enhetsnivå. |
| US1-T24 | US1-R2 | Integration | Aviseringstjänsten kastar ett fel vid en beställning | **OSÄKER** (SF12) om beställningen ska gälla. Oavsett svar ska nästa anrop till API:et få ett svar. Den delen är ett **härlett robusthetskrav**, inte ett direkt krav i krav eller kontrakt (SF32). | Felet syns först i servern: processen ska överleva och nästa HTTP-anrop ska få svar. Aviseringstjänsten byts mot en som kastar fel. |
| US1-T22 | US1-R5 | E2E (inte implementerat) | En kund som redan har beställt beställer igen via webben | En ny betald beställning | Gäller kundens flöde i webbläsaren (US1-R5): formulär, API och kvitto två gånger i rad. Lägre nivåer visar inte att webbsidan klarar en andra beställning. |
| US1-T23 | US1-R5 | E2E (kan inte genomföras i dag, se 3.1) | Betaltjänsten svarar inte första gången, och kunden försöker igen via webben | Andra försöket ger en betald beställning | Gäller att kunden kan försöka igen i webbläsaren efter ett betalningsfel. Hindret beskrivs i 3.1. |
| US1-T26 | US1-R8 | Integration (preliminär, SF13) | Beställning med en annan kunds `kundId`, utan inloggning | **OSÄKER** (SF13) | Behörighet gäller vem som anropar API:et och syns bara genom HTTP-anrop. Preliminär: SF13 avgör om inloggning ska finnas. |
| US2-T9 | US2-R1 | Enhet | 1 vegokasse, ingen rabattkod | Att betala 608,00 kr, varav moms 65,14 kr | Momsen (12/112) räknas i `pris.ts` utan beroenden. Exakta öresbelopp prövas billigast och tydligast på enhetsnivå. |
| US2-T10 | US2-R1 | Enhet | 2 snabbkassar, ingen rabattkod | Att betala 800,00 kr, varav moms 85,71 kr | Momsen (12/112) räknas i `pris.ts` utan beroenden. Exakta öresbelopp prövas billigast och tydligast på enhetsnivå. |
| US2-T11 | US2-R1 | Enhet | 1 vegokasse och `VALKOMMEN20`, kundens första beställning | Delsumma 549,00 kr, rabatt 109,80 kr, frakt 59,00 kr, att betala 498,20 kr, varav moms 53,38 kr | Momsen (12/112) räknas i `pris.ts` utan beroenden. Exakta öresbelopp prövas billigast och tydligast på enhetsnivå. Rabatten räknas i samma kedja. |
| US3-T25 | US3-R2 | Enhet | Namn `Anna Svensson`, postnummer `11455` | Etiketten blir `A. SVENSSON, 11455` | `etikett()` är en ren funktion. Teckenhantering och ovanliga namn prövas direkt utan server. |
| US3-T26 | US3-R2 | Enhet | Namn `Åsa Öberg`, postnummer `12630` | Etiketten blir `Å. ÖBERG, 12630` | `etikett()` är en ren funktion. Teckenhantering och ovanliga namn prövas direkt utan server. |
| US3-T28 | US3-R2 | Enhet | Namn `Cher` (ett ord), postnummer `11455` | Etiketten blir `CHER, 11455` och kraschar inte. **Vårt antagande** (SF29), inte ett krav. | `etikett()` är en ren funktion. Teckenhantering och ovanliga namn prövas direkt utan server. |
| US3-T29 | US3-R2 | Enhet | Namn `Anna af Klint`, postnummer `11455` | Etiketten blir `A. KLINT, 11455`. **Vårt antagande** (SF29), inte ett krav. | `etikett()` är en ren funktion. Teckenhantering och ovanliga namn prövas direkt utan server. |
| US3-T24 | US3-R7 | Integration (preliminär, SF13, SF31) | `GET /kunder/{id}` utan inloggning, för en kund med allergier | **OSÄKER** (SF13, SF31). Enligt AK5 ska allergierna bara användas för packningen. | Gäller vad `GET /kunder/{id}` lämnar ut utan inloggning, och det syns bara i HTTP-svaret. Preliminär: SF13 och SF31. |
| US4-T4 | US4-R1 | Enhet | Avbokning söndag 8 nov 23.58.59 | 200, status `AVBOKAD`, beloppet betalas tillbaka | Samma regel som US1-T7–T11 (G1). Testas en gång på enhetsnivå med inskickad klocka. En fejkad betaltjänst gör att status och återbetalning kan kontrolleras. |
| US4-T5 | US4-R1 | Enhet | Avbokning söndag 8 nov 23.59.00 | **OSÄKER** (SF2). Resultatet bestäms inte förrän SF2 är besvarad. | Samma regel som US1-T7–T11 (G1). Testas en gång på enhetsnivå med inskickad klocka. En fejkad betaltjänst gör att status och återbetalning kan kontrolleras. |
| US4-T6 | US4-R1 | Enhet | Avbokning söndag 8 nov 23.59.59 | **OSÄKER** (SF2). Resultatet bestäms inte förrän SF2 är besvarad. | Samma regel som US1-T7–T11 (G1). Testas en gång på enhetsnivå med inskickad klocka. En fejkad betaltjänst gör att status och återbetalning kan kontrolleras. |
| US4-T7 | US4-R1 | Enhet | Avbokning måndag 9 nov 00.00.00 | 409 `BRYTTID_PASSERAD`. Status fortfarande `BETALD`, ingen återbetalning. | Samma regel som US1-T7–T11 (G1). Testas en gång på enhetsnivå med inskickad klocka. En fejkad betaltjänst gör att status och återbetalning kan kontrolleras. |
| US4-T8 | US4-R1 | Enhet | Avbokning måndag 9 nov 00.30 (vintertid) | 409 `BRYTTID_PASSERAD`, ingen återbetalning | Samma regel som US1-T7–T11 (G1). Testas en gång på enhetsnivå med inskickad klocka. En fejkad betaltjänst gör att status och återbetalning kan kontrolleras. |
| US4-T9 | US4-R1 | Enhet | Vecka 2026-W24, avbokning måndag 8 juni 01.30 (sommartid) | 409 `BRYTTID_PASSERAD`, ingen återbetalning | Samma regel som US1-T7–T11 (G1). Testas en gång på enhetsnivå med inskickad klocka. En fejkad betaltjänst gör att status och återbetalning kan kontrolleras. |
| US4-T10 | US4-R1 | Integration | Avbokning onsdag 11 nov, alltså inne i leveransveckan | 409 `BRYTTID_PASSERAD`, ingen återbetalning | Kontrollerar att `DELETE /bestallningar/{id}` svarar 409 enligt kontraktet. Gränsvärdena testas redan på enhetsnivå. |
| US4-T19 | US4-R3 | Integration (preliminär, SF13) | Avbokning av en annan kunds beställning, utan inloggning | **OSÄKER** (SF13) | Behörighet gäller vem som anropar API:et och syns bara genom HTTP-anrop. Preliminär: SF13 avgör om inloggning ska finnas. |
| US4-T17 | US4-R6 | Integration | Aviseringstjänsten har kastat ett fel vid en avbokning. Därefter görs ett nytt anrop, `GET /kassar`. | Det nya anropet får ett normalt svar: 200 med de tre kassarna. **Härlett robusthetskrav**, inte ett direkt krav i krav eller kontrakt (SF32). | Kräver en riktig server: aviseringsfelet får inte stoppa processen, och nästa anrop (`GET /kassar`) ska få 200. |
| US1-T18 | US1-R4 | Integration | Betaltjänsten svarar med fel vid en beställning | 502 `BETALTJANST_SVARAR_INTE`. Ingen beställning skapas, och ingen finns i plocklistan för veckan. | Kontraktets svar 502 och att plocklistan förblir tom kontrolleras genom API:et (`POST /bestallningar`, `GET /plocklista`) med en betaltjänst som fallerar. |
| US1-T20 | US1-R4 | Fastställs (SF8) | Betaltjänsten debiterar, men svaret försvinner | **OSÄKER** (SF8): ska debiteringen återföras? | Fastställs: SF8 avgör om debiteringen ska återföras. Svaret avgör om det blir logik i `Bestallningar` (enhet) eller ett avstämningsflöde utanför API:et. |
| US1-T21 | US1-R4 | Integration (preliminär, SF9) | Samma beställning skickas två gånger direkt efter varandra | **OSÄKER** (SF9): en eller två beställningar? | Två HTTP-anrop direkt efter varandra mot samma server. Dubbletterna uppstår i hur API:et tar emot upprepade anrop. Preliminär: SF9. |
| US3-T12 | US3-R5 | Enhet | Postnummer `09999` | 400 `UTANFOR_LEVERANSOMRADE` | Gränsen 10000–19999 ligger i `arILeveransomrade` och `Kundregister`. `Fel` innehåller både kod och status, så felkoden och statusen 400 syns redan på enhetsnivå. |
| US3-T13 | US3-R5 | Enhet | Postnummer `10000` | 201, kunden skapas | Gränsen 10000–19999 ligger i `arILeveransomrade` och `Kundregister`. `Fel` innehåller både kod och status, så felkoden och statusen 400 syns redan på enhetsnivå. |
| US3-T14 | US3-R5 | Enhet | Postnummer `19999` | 201, kunden skapas | Gränsen 10000–19999 ligger i `arILeveransomrade` och `Kundregister`. `Fel` innehåller både kod och status, så felkoden och statusen 400 syns redan på enhetsnivå. |
| US3-T15 | US3-R5 | Enhet + Integration | Postnummer `20000` | 400 `UTANFOR_LEVERANSOMRADE` | Gränsen prövas på enhetsnivå. Integrationstestet kontrollerar att `POST /kunder` ger 400 med rätt kod, vilket e2e-flöde 3 bygger på (se ovan). |
| US3-T21 | US3-R11 | Integration | Allergier `["nötter","gluten"]` | Kunden skapas, och allergierna sparas för packningen | Gäller att allergilistan tas emot som JSON och sparas genom `POST /kunder`. Hur det kan kontrolleras beror på SF31. |
| US3-T23 | US3-R11 | Integration (preliminär, SF28) | Allergier `"nötter"` (en sträng, inte en lista) | **OSÄKER** (SF28): ska det avvisas eller tolkas? | Gäller hur API:et hanterar fel JSON-typ i förfrågan (sträng i stället för lista). Preliminär: SF28. |
| US4-T13 | US4-R2 | Enhet | Två avbokningar av samma beställning skickas samtidigt | Exakt en återbetalning. Status `AVBOKAD`. | Kapplöpningen (G5) uppstår i `Bestallningar.avboka`, mellan kontrollen och `await` på återbetalningen. Den kan framkallas förutsägbart med `Promise.all` och en fejkad betaltjänst, vilket är svårare via HTTP. |
| US4-T15 | US4-R5 | Enhet | 1) Kunden avbokar. Betaltjänsten genomför återbetalningen, men svaret når aldrig Matkassen. 2) Kunden avbokar samma beställning igen. | Efter det första anropet kan beställningen inte återbetalas igen. Det andra avbokningsförsöket leder inte till någon ny återbetalning. Totalt betalas beloppet tillbaka exakt en gång. | Kräver en betaltjänst som genomför återbetalningen men sedan kastar fel. Det styrs enklast med en fejk direkt mot `Bestallningar`. |
| US2-T5 | US2-R2 | Enhet | 2 snabbkassar, ingen rabattkod (exakt 800 kr) | Frakt 0,00 kr, att betala 800,00 kr | Gränsen för fri frakt (800 kr, `>=`) är ren logik i `pris.ts`. |
| US2-T6 | US2-R2 | Enhet | 1 familjekasse, ingen rabattkod (699 kr) | Frakt 59,00 kr, att betala 758,00 kr | Gränsen för fri frakt (800 kr, `>=`) är ren logik i `pris.ts`. |
| US2-T15 | US2-R4 | Enhet | `VALKOMMEN20` när kunden har en tidigare betald beställning | 400 `RABATTKOD_BARA_FORSTA` | Regeln ligger i `rabattprocent`, som får uppgift om tidigare beställningar som indata. `Fel` innehåller kod och status. |
| US2-T17 | US2-R4 | Fastställs (SF17) | Samma person och adress, ny e-postadress och nytt konto, `VALKOMMEN20` | **OSÄKER** (SF17) | Fastställs: SF17 avgör om samma person ska kännas igen. Svaret avgör om det blir logik i kundregistret (enhet) eller en manuell kontroll. |
| US2-T27 | US2-R8 | Fastställs (SF20) | Kunden har fyllt i formuläret men inte betalat | **OSÄKER** (SF20). Storyn säger att kunden ska se vad beställningen kostar innan betalningen. | Fastställs: SF20 avgör vad kunden ska se före betalningen. Svaret avgör om det är ett API-anrop (integration) eller bara syns på webbsidan (e2e). |
| US3-T16 | US3-R1 | Integration | Registrering med samma e-postadress som en befintlig kund | 409 `EPOST_FINNS` (enligt `openapi.yaml`) | Statusen 409 ska följa `openapi.yaml`. Kontraktets statuskod kontrolleras på API-nivå. |
| US3-T11 | US3-R4 | Enhet (preliminär, SF26) | Postnummer `114 55` | **OSÄKER** (SF26) | Formatkontrollen ligger i `Kundregister` (`POSTNUMMERFORMAT`). Preliminär: om SF26 säger att mellanslag ska tas bort kan det ske redan i API-lagret. |

Sammanlagt 45 testfall: 13 från US-1, 8 från US-2, 13 från US-3 och 11 från US-4. 15 av dem är markerade `OSÄKER` och kan inte skrivas klart förrän verksamheten har svarat. För US1-T24 gäller det bara den del som handlar om beställningen. Den andra delen, att servern ska fortsätta svara, är ett härlett robusthetskrav (SF32). Den kan testas redan nu, men verksamheten behöver bekräfta kravet.

### 3.0 Implementerade testfall

Den 16 december 2026 implementerades följande testfall. Alla är gröna.

| Fil | Testfall |
|---|---|
| `tests/enhet/leverans.test.ts` | Bryttiden (G1): US1-T7/US4-T4, US1-T9/US4-T7, US1-T10/US4-T8 och US1-T11/US4-T9. Varje test täcker regeln för både beställning och avbokning. |
| `tests/enhet/pris.test.ts` | Moms: US2-T9, US2-T10 och US2-T11. Frakt: US2-T5 och US2-T6. |
| `tests/integration/kontrakt.test.ts` | Integrationsdelen av US3-T15: `POST /kunder` med postnummer `20000` ger 400 `UTANFOR_LEVERANSOMRADE`. Implementerad den 16 december 2026, grön. |
| `tests/enhet/testdata-datadrivet.test.ts` | Datadrivet test för US3-R2 med flera, US-1, US-2 och US-3. Det skapar sin egen syntetiska data med `generera()` (seed `20261216`) och läser inga filer. 6 skrivna tester ger 489 testfall: registrering och etikett för 200 kunder, pris, rabatt, frakt och felkoder för 285 beställningar, plocklistan per vecka och tre kontroller av själva datan. Facit kommer ur kraven, inte ur koden. Implementerat den 16 december 2026, grönt. |

**Delvis täckta.** US4-T4 och US4-T7 förväntar sig också att avbokningen ger rätt status och återbetalning. Det kontrolleras inte, eftersom testerna bara prövar själva bryttidsregeln. US3-T15 är bara implementerat på integrationsnivå. Enhetsdelen saknas.

**Delvis täckta av det datadrivna testet.** US3-T28 kontrolleras bara så långt att etiketten inte kraschar. Det antagna formatet `CHER, 11455` kontrolleras inte. US3-T29 täcks inte, eftersom generatorn medvetet bara skapar efternamn med ett ord. Båda behöver egna enhetstester med de förväntade resultaten i tabellen ovan.

**Tillägg 16 december 2026 kl. 16:06: egna tester för US3-T28 och US3-T29.** Stycket ovan beskriver läget innan testerna fanns och står kvar som historik. Båda testfallen har nu egna enhetstester i `tests/enhet/etikett-antagande.test.ts`, och båda var gröna från början. Implementationen behövde inte ändras.

| Testfall | Indata | Förväntat resultat (antagande SF29) | Resultat |
|---|---|---|---|
| US3-T28 | `Cher`, postnummer `11455` | `CHER, 11455` | Grönt |
| US3-T29 | `Anna af Klint`, postnummer `11455` | `A. KLINT, 11455` | Grönt |

Testerna hittar inga fel. De låser antagandet som regressionstester, så att en ändring av formatet syns. Om verksamheten svarar på SF29 med något annat ändras antagandet, testerna och koden. Underlaget finns i `sessionslogg/2026-12-16-testdata.md`.

**Inte implementerade.** Övriga testfall i tabellen ovan, bland dem övriga integrationsfall och de två e2e-fallen.

**Före och efter.** De sju första enhetstesterna avslöjade tre fel i produktionskoden: bryttiden i UTC, momsformeln och gränsen för fri frakt. De gick från röda till gröna när felen rättades. Underlaget finns i `docs/testresultat-fore-efter.md`.

**Fel som den syntetiska testdatan hittade i `etikett()` (US3-R2).** Det datadrivna testet gav 12 röda och 474 gröna testfall mot koden före rättningen. Underlaget finns i `sessionslogg/2026-12-16-testdata.md`.

| | Fel 1: titel eller suffix på etiketten | Fel 2: namn med ett ord |
|---|---|---|
| Röda testfall | 8 (kantfallen `titel-i-namn` och `suffix-i-namn`) | 4 (kantfallet `namn-ett-ord`) |
| Testrad | `tests/enhet/testdata-datadrivet.test.ts:70`, som jämför etiketten med facit | `tests/enhet/testdata-datadrivet.test.ts:76`, `not.toThrow()` |
| Vad som hände | `Dr. Åsa Persson` gav `D. PERSSON` och `Leo Öberg Jr.` gav `L. JR.` | `Cher` gav `TypeError`, eftersom efternamnet saknades |
| Krav som bröts | US-3 AK6: etiketten visar förnamnets initial och efternamnet | US3-T28: etiketten får inte krascha |
| Grundorsak | `etikett()` delade namnet vid mellanslag och tog första och sista ordet, utan undantag för titlar | Samma kod läste sista ordet även när det bara fanns ett ord |

**Rättningen** (`src/kunder.ts`, godkänd av användaren):
- `etikett()` delar nu namnet vid blanktecken och tar bort tomma ord och kända titlar och suffix (konstanten `TITLAR_OCH_SUFFIX`).
- Med ett ord kvar visas det med versaler. Annars blir första ordet initial och sista ordet efternamn.
- Både listan med titlar och formatet för ett ord är våra antaganden (se SF29 och 6.1).

Efter rättningen var alla testfall gröna, och testerna ändrades inte. De röda fallen finns kvar som regressionstester. Efter senare ändringar i generatorn har testet 489 testfall.

### 3.1 E2E-flöden

Kursen kräver 3–5 e2e-flöden, och Matkassen har tre. Den 16 december 2026 kördes `npm run test:e2e`, och alla 14 befintliga e2e-tester gick igenom. `npx playwright test -g "avboka"` gick också igenom. Samma dag togs två redundanta pristester bort (se nedan). Därefter har sviten 12 e2e-tester, och alla 12 gick igenom. Flöde 1 har 7 tester (6 av dem är pristester), flöde 2 har 1 och flöde 3 har 4.

**Befintliga flöden som har gått igenom:**

| Flöde | Befintligt test | Vad testet verifierar | Status 2026-12-16 | Motivering |
|---|---|---|---|---|
| 1. Beställa och få kvitto | `bestall.spec.ts`: "en kund kan beställa en kasse och får ett kvitto" | Formulär, API, betalning och kvitto fungerar tillsammans, och kvittot visar status Betald | Godkänt | **Viktigt:** kärnflödet i US-1 och US-2. Om det går sönder kan ingen kund beställa. Det är också förutsättningen för US1-T22 (US1-R5). **Webbläsaren:** formuläret i `public/app.js` gör två anrop i följd (`POST /kunder` och sedan `POST /bestallningar`) och bygger kvittot av svaret. Den logiken körs bara i webbläsaren. **Lägre nivåer räcker inte:** integrationstesterna prövar anropen ett i taget men inte att sidan kopplar ihop dem och visar rätt kvitto. |
| 2. Avboka | `bestall.spec.ts`: "en beställning går att avboka" | En beställning och en avbokning i två steg på samma sida. Kvittot visar status Avbokad. | Godkänt | **Viktigt:** US-4. Kunden ska kunna avboka före bryttiden och få pengarna tillbaka (US4-R1, G1). **Webbläsaren:** avbokningen startas med knappen på kvittot. Sidan skickar `DELETE /bestallningar/{id}` med id:t från den beställning den nyss fick och visar sedan status Avbokad. **Lägre nivåer räcker inte:** bryttiden testas på enhetsnivå och 409 på integrationsnivå (US4-T10). Att sidan avbokar rätt beställning och visar resultatet syns bara här. |
| 3. Ett fel visas för kunden | `bestall.spec.ts`: "ett postnummer utanför leveransområdet ger ett felmeddelande" | En felkod från API:et visas som ett begripligt meddelande | Godkänt | **Viktigt:** US3-R10. En felkod som saknar text i gränssnittet blir "Något gick fel", och kunden vet inte vad som är fel. **Webbläsaren:** texterna finns bara i webbsidans lista `FELTEXTER` i `public/app.js`. Det är där en kod kan saknas. **Lägre nivåer räcker inte:** integrationstestet för US3-T15 visar att API:et svarar 400 `UTANFOR_LEVERANSOMRADE`, men inte vad kunden ser. |

**Det som saknas eller inte kan genomföras.** Utom integrationstestet för flöde 3 är inget av detta implementerat:

| Vad | Status | Hinder |
|---|---|---|
| US1-T22: en kund som redan har beställt beställer igen via webben | **Inte implementerat.** Kan läggas till som ett andra steg i flöde 1, eller bli ett fjärde flöde. | Inget tekniskt hinder |
| US1-T23: nytt försök via webben efter att betaltjänsten inte svarat | **Kan inte genomföras i dag** | E2e-servern (`npm start`) startar alltid med en betaltjänst som aldrig fallerar och kan inte styras från testet. Det behöver beslutas om servern ska bli styrbar, eller om US1-T23 räknas som täckt av US1-T22, eftersom felet är detsamma (US1-R5). |
| Integrationstestet för flöde 3 (US3-T15, 400 `UTANFOR_LEVERANSOMRADE`) | **Implementerat** 2026-12-16 i `tests/integration/kontrakt.test.ts`, grönt | – |
| Integrationstester för de tre andra felmeddelandetesterna: `OGILTIG_EPOST` (US3-T6), `OGILTIGT_ANTAL` (US1-T4) och `OKAND_RABATTKOD` (US2-T26) | **Inte implementerat**, och testfallen finns inte bland de 45 | De tre e2e-testerna står kvar tills integrationstesterna finns och har gått igenom. När bara flöde 3 finns kvar kontrolleras inte längre feltexterna för övriga felkoder. Det gäller US3-R10 (riskvärde 4) och behöver beslutas som en avgränsning. |

**Pristesterna i `pris.spec.ts`.** Fyra pristester hade gröna motsvarigheter på enhetsnivå. De granskades den 16 december 2026. Själva beloppen räknas i `src/pris.ts` och testas på enhetsnivå. Det som bara syns i webbläsaren är att `visaKvitto()` i `public/app.js` sätter rätt fält på rätt kvittorad (`data-falt`) och formaterar beloppet med `kronor()`. Ett e2e-test togs därför bort bara om dess webbläsardel också kontrolleras av ett annat e2e-test som är kvar.

| E2e-test | Enhetstest för beräkningen | Det som bara syns i webbläsaren | Beslut |
|---|---|---|---|
| "två vegokassar kostar 1 098 kr" | "två vegokassar kostar 1 098 kr" | Raden `delsumma` med ett fyrsiffrigt belopp, och att antal större än 1 skickas från formuläret. Det kontrolleras också av "tre familjekassar kostar 2 097 kr" (2097,00 kr) och "frakten är fri för två vegokassar" (antal 2). | **Borttaget** 2026-12-16 |
| "en familjekasse kostar 699 kr plus frakt" | US2-T6 | Raderna `delsumma` och `attBetala`, och valet av familjekassen. Det kontrolleras också av snabbkasse- och vegokassetesterna (`delsumma`, `attBetala`) och av "tre familjekassar kostar 2 097 kr" (familjekassen i formuläret). | **Borttaget** 2026-12-16 |
| "rabattkoden VALKOMMEN20 ger 20 procent" | US2-T11 | Raden `rabatt` och att en giltig rabattkod från formuläret ger ett kvitto. Inget annat e2e-test kontrollerar raden `rabatt`. | **Behålls** |
| "momsen visas på kvittot" | US2-T9 | Raden `moms`. Inget annat e2e-test kontrollerar den. | **Behålls** |

De sex pristesterna som är kvar hör till flöde 1 och kontrollerar kvittoraderna `delsumma`, `frakt`, `rabatt`, `attBetala` och `moms`. Snabbkassen, vegokassen, tre familjekassar och fri frakt för två vegokassar saknas bland de 45 testfallen. De motsvarar US2-T1–T3 och ett fall för frakten i testplanen för US-2. De står kvar på e2e-nivå, eftersom de är de enda testerna för de raderna och kombinationerna.

**E2e-testet "momsen visas på kvittot" hade fel förväntat värde.**
- Testet förväntade sig 72,96 kr, men enligt kravet är momsdelen av 608,00 kr 65,14 kr. Det gick igenom bara för att koden räknade fel på samma sätt.
- Den 16 december 2026 rättades momsberäkningen i `src/pris.ts`. Testets förväntade värde ändrades till 65,14 kr.
- Momsen verifieras nu mot kravet både av e2e-testet och av enhetstestet US2-T9. E2e-testet står kvar, eftersom det är det enda test som kontrollerar att momsen visas på kvittot (se tabellen ovan).

**Övriga hinder:**
- **US1-T24 och US4-T17.** Ett aviseringsfel får processen att stanna. I ett integrationstest som körs i samma process som vitest kan det fälla hela testkörningen i stället för bara testet. Det kan krävas att servern körs i en egen process, men det vet vi först när testet är skrivet.
- **US3-T21 beror på SF31.** Om API:et inte får lämna ut allergier finns inget HTTP-svar att kontrollera dem i.
- **Flöde 2 använder den riktiga klockan.** Om testet körs precis före en bryttid kan veckan hinna passera mellan beställning och avbokning. Risken är liten.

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

US2-R3 är ändå testad sedan 18 december 2026 (se 2.2).

**4. Sju risker har riskvärde 3 men konsekvens 3.** Testplanerna säger att fyra av dem redan är testade. De befintliga testerna i `tests/` har granskats mot planernas testfall.

Körningar:
- `npm test` den 15 december 2026: 15 av 15 enhets- och integrationstester gick igenom.
- `npm run test:e2e` den 16 december 2026: 14 av 14 e2e-tester gick igenom.

Täckningen räknas bara som styrkt när ett test kontrollerar det som risken handlar om, inte bara att huvudflödet fungerar.

| Risk | Befintliga tester | Vad de kontrollerar | Vad de inte kontrollerar | Bedömning |
|---|---|---|---|---|
| US3-R13: en kund med giltiga uppgifter kan inte registrera sig | Integrationstestet "POST /kunder skapar en kund" och enhetstestet "en ny kund får ett kundnummer". Båda gick igenom. | Giltiga uppgifter ger 201 och ett kundnummer, alltså US3-T1. | – | **Täckt** |
| US1-R13: en giltig beställning avvisas | Integrationstestet "POST /bestallningar skapar en betald beställning" och e2e-testet "en kund kan beställa en kasse och får ett kvitto". Båda gick igenom. | En giltig beställning ger 201 och status `BETALD`, och kvittot visar Betald | Att kunden får ett meddelande med leveransdagen (AK1, US1-T1). Gränsen antal 3 (US1-T2). | **Delvis täckt** |
| US4-R13: en giltig avbokning avvisas | Bara e2e-testet "en beställning går att avboka". Det gick igenom. | Kvittot visar status Avbokad | Återbetalningen och meddelandet (AK1, US4-T1). Det finns inget enhets- eller integrationstest för avbokning. | **Delvis täckt** |
| US2-R12: fel kassepris eller delsumma | Enhetstestet "två vegokassar kostar 1 098 kr" och e2e-testerna i `pris.spec.ts`. Alla gick igenom. | Delsumma och belopp att betala för alla tre kassarna, för 2 vegokassar och för 3 familjekassar. Sedan 2026-12-16 kontrolleras 2 vegokassar och 1 familjekasse bara på enhetsnivå, eftersom de två e2e-testerna togs bort som redundanta (se 3.1). | Priserna i `GET /kassar` (US2-T4). Integrationstestet kontrollerar bara att listan har tre kassar. På enhetsnivå kontrolleras 2 vegokassar, 2 snabbkassar (US2-T5, US2-T10) och 1 familjekasse (US2-T6). 1 snabbkasse, 1 vegokasse och 3 familjekassar kontrolleras bara på e2e-nivå. | **Täckt för det kunden debiteras.** Priserna i `GET /kassar` kontrolleras inte. |

US3-R13 räknas alltså som täckt, och US2-R12 som täckt för det kunden debiteras. Kvar för US2-R12 är US2-T4, priserna i `GET /kassar`. Fyra pristester i e2e granskades, två togs bort och två behölls (se 3.1).

Övriga fem risker med riskvärde 3 och konsekvens 3 är **inte** styrkt täckta och ska tas med först i nästa omgång:

- US1-R13: en giltig beställning avvisas, till exempel US1-T1 med meddelandet
- US3-R6: kundnummer krockar
- US4-R7: en avbokad beställning finns kvar på plocklistan
- US4-R8: fel belopp betalas tillbaka
- US4-R13: en giltig avbokning avvisas, till exempel US4-T1

Sammanlagt 53 risker: 21 i matrisen, 14 med värde 1–2 och 18 med värde 3–4.

## 5. Frågor till verksamheten

31 av de 32 frågorna är **OBESVARADE**. SF29 har ett nedskrivet **ANTAGANDE**, eftersom ett datadrivet test behövde ett bestämt förväntat resultat för etiketten (se 6.1). Antagandet är vårt och inte verksamhetens svar. Frågor som är identiska eller tydligt överlappar är sammanslagna, och kolumnen Källa visar vilka frågor i planerna de ersätter.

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
| SF29 | Hur ska etiketten se ut när kunden bara har ett namn, eller ett efternamn i flera ord (`af Klint`, `Garcia Lopez`)? | US3-F8 | US3-T28, US3-T29 | **ANTAGANDE** (se 6.1). Ett namn med ett enda ord visas i sin helhet med versaler: `Cher` → `CHER, 11455`. Ett namn med flera ord ger första ordets initial och sista ordet som efternamn: `Anna af Klint` → `A. KLINT, 11455`. Kraven säger inget om detta. Antagandet beskriver dagens beteende och ändras om verksamheten bestämmer något annat. |
| SF30 | Ska `OGILTIG_JSON` in i kontraktet? | US3-F9 | US3-T31 | **OBESVARAD** |

De 37 frågorna i planerna (11 + 9 + 10 + 7) har blivit 30 frågor (SF1–SF30), och strategin har lagt till två nya (SF31 och SF32). Det blir 32 frågor. 31 är öppna, och SF29 har ett antaget svar. US4-F1 är delad mellan SF1 och SF2.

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
| Påståenden om befintlig testtäckning | Granskat efter körningen av alla e2e-tester den 16 december 2026 (14 av 14 godkända). US3-R13 är täckt, och US2-R12 är täckt för det kunden debiteras. US1-R13 och US4-R13 är delvis täckta (se avsnitt 4, punkt 4). |
| Testnivå | Ifylld för alla 45 testfall enligt principen om lägsta synliga nivå (se avsnitt 3). En nivå säger inte att testet är implementerat. Avsnitt 3.0 visar vilka som är implementerade. |

### 6.0 Testfördelning, körtid och testgrindar

**Så visas fördelning och körtid**

| Kommando | Vad det visar |
|---|---|
| `npm run fordelning` | Två skilda mått per nivå: skrivna tester med andel, och körda testfall. Testerna körs inte, så kommandot är snabbt. |
| `npm run fordelning -- --tid` | Kör dessutom varje nivå och visar körtid och resultat (grön eller röd) per nivå |

**`npm run fordelning` är ett rapportverktyg, inte en CI-grind**
- Kommandot avslutas med kod 0 även när en nivå är röd, så det kan inte stoppa en körning. Grindarna är jobben i `.github/workflows/test.yml` (se nedan).
- Med `--tid` körs också `npm run test:e2e`. Lokalt återanvänder Playwright en server som redan svarar på http://localhost:3000 (`reuseExistingServer` i `playwright.config.ts`). Om en gammal server är igång testas alltså den.
- Verktyget visar två mått som inte blandas ihop:
  - **Skrivna tester** är testdeklarationer. Verktyget söker efter rader som börjar med `test(` i `tests/enhet`, `tests/integration` och `tests/e2e`. En datadriven deklaration, alltså en loop runt `test(` eller `test.each`, räknas en gång. `it(`, `test.skip(` och `test.only(` räknas inte; i dag finns inga sådana på de tre nivåerna.
  - **Körda testfall** är de testfall som testverktyget kör. Varje varv i en datadriven deklaration räknas för sig. Siffran hämtas med `vitest list --staticParse=false --json` och `playwright test --list --reporter=json`. Testfallen samlas in men körs inte. Om ett listkommando misslyckas visas "okänt".
- **Andelarna bygger bara på skrivna tester.** Annars skulle en enda datadriven deklaration, som `tests/enhet/testdata-datadrivet.test.ts` med 6 deklarationer och 489 testfall, få enhetsnivån att se ut att utgöra 97 % av sviten.
- Testerna i `tests/instabila/` räknas inte i något av måtten.

**Före och efter Arbete 2, uppmätt den 16 december 2026.** Siffrorna i tabellen är skrivna tester. Båda lägena mättes med samma verktyg, `verktyg/fordelning.ts --tid` som det såg ut efter Arbete 2, tre gånger var på samma dator. Tabellen visar medianen.

- **Före:** startkoden, commit `39fcd82`. Den packades upp i en separat katalog med `git archive 39fcd82 src public tests package.json tsconfig.json vitest.config.ts playwright.config.ts`, och dagens `verktyg/fordelning.ts` kopierades in.
- **Efter:** arbetskopian efter Arbete 2.

| Nivå | Tester före | Andel före | Körtid före | Tester efter | Andel efter | Körtid efter |
|---|---|---|---|---|---|---|
| Enhet | 11 | 38 % | 0,4 s | 19 | 51 % | 0,4 s |
| Integration | 4 | 14 % | 0,4 s | 6 | 16 % | 0,4 s |
| E2E | 14 | 48 % | 4,2 s | 12 | 32 % | 3,7 s |
| **Totalt** | **29** | | **5,1 s** | **37** | | **4,6 s** |

Alla nivåer var gröna i alla sex körningarna. De tre körningarna gav totalt 5,0–5,1 s före och 4,5–4,6 s efter.

**Tolkning:**
- Andelen enhetstester har ökat från 38 % till 51 %, och andelen e2e har minskat från 48 % till 32 %.
- Den totala körtiden har sjunkit med ungefär en halv sekund trots åtta fler tester. Det beror troligen på att två e2e-tester togs bort, eftersom e2e är den enda nivå där varje test tar märkbar tid.
- Startkoden var grön på alla nivåer trots felen i bryttid, moms och frakt. De gamla testerna hittade inte felen (se 6.3 och `docs/testresultat-fore-efter.md`).

**Nuläge efter Arbete 3, uppmätt den 16 december 2026** med `npm run fordelning -- --tid`, en körning:

| Nivå | Skrivna tester | Andel | Körda testfall | Körtid |
|---|---|---|---|---|
| Enhet | 25 | 58 % | 508 | 0,5 s |
| Integration | 6 | 14 % | 6 | 0,4 s |
| E2E | 12 | 28 % | 12 | 3,9 s |
| **Totalt** | **43** | | **526** | **4,9 s** |

Alla nivåer var gröna. Enhetsnivån har sex nya skrivna tester jämfört med tabellen ovan. Alla sex finns i det datadrivna testet `tests/enhet/testdata-datadrivet.test.ts` och kör tillsammans 489 testfall. De övriga 19 enhetstesterna är desamma som efter Arbete 2. Skillnaden mellan måtten finns bara på enhetsnivån. `npm test` kör 514 testfall, alltså enhet och integration (508 + 6).

**Aktuell mätning, 16 december 2026 kl. 16:06,** efter att US3-T28 och US3-T29 fick egna tester. Mätningen gjordes med `npm run fordelning -- --tid`, en körning. Tabellen ovan står kvar som den tidigare mätningen.

| Nivå | Skrivna tester | Andel | Körda testfall | Körtid |
|---|---|---|---|---|
| Enhet | 27 | 60 % | 510 | 0,5 s |
| Integration | 6 | 13 % | 6 | 0,5 s |
| E2E | 12 | 27 % | 12 | 4,0 s |
| **Totalt** | **45** | | **528** | **5,0 s** |

Alla nivåer var gröna. Jämfört med den tidigare mätningen har enhetsnivån två nya skrivna tester och två nya körda testfall, alla i `tests/enhet/etikett-antagande.test.ts`. `npm test` kör 516 testfall (510 + 6).

**Kontroll 18 december 2026** med `npm run fordelning`, utan `--tid`. Körtiden mättes alltså inte. Tabellerna ovan står kvar som tidigare mätningar. Mätningen gäller arbetskopian, som har tre testfiler som inte är incheckade. Kolumnen "Incheckat" visar samma mått för incheckningen `a26b365`, räknat per fil med verktygets definition (rader som börjar med `test(`).

| Nivå | Skrivna tester | Andel | Körda testfall | Incheckat: skrivna tester | Incheckat: andel |
|---|---|---|---|---|---|
| Enhet | 40 | 69 % | 523 | 31 | 63 % |
| Integration | 6 | 10 % | 6 | 6 | 12 % |
| E2E | 12 | 21 % | 12 | 12 | 24 % |
| **Totalt** | **58** | | **541** | **49** | |

Skillnaden mot mätningen kl. 16:06 finns bara på enhetsnivån:
- **4 skrivna tester och 4 körda testfall** i `tests/enhet/pris-mutanter.test.ts`. Filen är incheckad i `a26b365` men kom till efter mätningen kl. 16:06.
- **9 skrivna tester och 9 körda testfall** i tre filer som inte är incheckade: `incident-w46.test.ts` (3), `incident-k2764.test.ts` (1) och `rabattkod-giltighet.test.ts` (5). De hör till utredningen i `docs/incident.md`.

Andelarna är avrundade och summerar till 100 % för arbetskopian och till 99 % för incheckningen. `npm test` kör 529 testfall i arbetskopian (523 + 6). Inga rader med `it(`, `test.skip(`, `test.only(` eller `test.each(` finns på de tre nivåerna.

Körtiden gäller hela npm-skriptet, alltså också start av testverktyget och, för e2e, servern. Den varierar mellan körningar och mellan datorer. Mätningen gjordes lokalt med Node v24.19.0, medan CI kör Node 22, så tiderna i CI kan skilja sig.

**Täckning av kontraktet på integrationsnivå:**
- `GET /bestallningar/{id}` täcks för båda svaren, 200 (`kontrakt.test.ts`) och 404 (`api.test.ts`).
- `GET /kassar` täcks för sitt enda svar, 200.
- `POST /kunder` täcks för 201 och 400 men inte för 409. Koden svarar 400 för `EPOST_FINNS` (`src/kunder.ts`), men `openapi.yaml` säger 409. Det är risk US3-R1 och testfall US3-T16. Testet läggs till när koden har rättats.
- Övriga svar i kontraktet har inget integrationstest ännu.

**Bedömning av fördelningen.** E2e-testerna är för många jämfört med integrationstesterna. Den 16 december 2026 togs två redundanta pristester bort ur e2e (se 3.1). Därefter var fördelningen 19 enhetstester, 6 integrationstester och 12 e2e-tester. Efter Arbete 3 är den 25, 6 och 12 skrivna tester (se nulägestabellen), och efter testerna för US3-T28 och US3-T29 är den 27, 6 och 12 (se den aktuella mätningen). Vid kontrollen den 18 december är den 31, 6 och 12 i incheckningen `a26b365`, och 40, 6 och 12 i arbetskopian med de tre testfilerna som inte är incheckade. Andelen e2e minskar ytterligare när tre av felmeddelandetesterna i e2e har ersatts på integrationsnivå och sedan tagits bort (se 3.1). Integrationsnivån behöver fler tester från avsnitt 3, till exempel US1-T12, US4-T10 och US1-T18.

**Testgrindar.** Grindarna finns i `.github/workflows/test.yml`. Ordningen bygger på körtid: de snabbaste testerna körs först och stoppar tidigt, och de dyraste körs sist.

| Grind | När | Vad som körs | Varför |
|---|---|---|---|
| 1. Snabba kontroller | Varje push och pull request | `npm run lint`, `npm run typecheck` och `npm run test:enhet` | Under en sekund för testerna. Fel i regler och beräkningar, som bryttid, moms och frakt, stoppas direkt. |
| 2. Integration | Pull request, när grind 1 är grön | `npm run test:integration` | Kontrollerar API-kontraktet: statuskoder och felkoder |
| 3. E2E | Pull request, när grind 2 är grön | `npx playwright install --with-deps chromium`, sedan `npm run test:e2e` | Långsammast. Kontrollerar de tre användarflödena genom webbsidan. |

Alla tre grindarna var gröna lokalt den 16 december 2026. I CI är `main` grön (körning 49708590781, commit `4258bc8`). Att kedjan stoppar på rött visades samma dag med PR #1, ett utkast med ett avsiktligt rött enhetstest. I körning 49709211771 misslyckades grind 1 i steget `npm run test:enhet`, och grind 2 och 3 hoppades över på grund av `needs`. PR:en stängdes utan merge. Underlaget finns i `sessionslogg/2026-12-16-ci.md`. `main` saknar grenskydd, så en röd PR stoppas av CI-kedjan men hindras inte från att mergas. Det är en inställning i repot och påverkar inte hur jobben fungerar. Testerna i `tests/instabila/` är avstängda, har en egen konfiguration och ingår inte i någon grind. De räknas inte heller av `npm run fordelning`.

### 6.1 Förväntade resultat som bygger på slutsatser och inte på ordagranna krav

- **US1-T24 och US4-T17**, att API:et ska fortsätta svara efter ett fel i aviseringstjänsten. Det är ett **härlett robusthetskrav**.
  - Varken `krav/user-stories.md` eller `openapi.yaml` säger något om tillgänglighet eller om vad som händer när en extern tjänst fallerar.
  - Kontraktet beskriver bara vilka svar varje anrop kan ge. Kravet bygger på att ett fel som drabbar en kund inte rimligen får hindra andra anrop.
  - Kravet bygger inte på hur koden beter sig, men det behöver bekräftas av verksamheten (SF32).
- **US4-T7**, "Status fortfarande `BETALD`": slutsatsen kommer av AK1 och AK2 i US-4. En avbokning som avvisas med `BRYTTID_PASSERAD` kan inte ha gett status `AVBOKAD`.
- **US3-T28 och US3-T29**, etiketten för ovanliga namn. Det är **vårt antagande**, inte ett krav. US-3 AK6 säger bara att etiketten visar förnamnets initial, efternamnet och postnumret. Kraven säger inte vad som gäller för ett namn med ett ord, eller hur ett efternamn i flera delar ska skiljas från ett mellannamn. Kunden har bara ett namnfält, så de två fallen går inte att skilja åt.
  - Ett enda ord visas i sin helhet med versaler: `Cher` → `CHER, 11455`.
  - Annars används första ordets initial och sista ordet som efternamn: `Anna af Klint` → `A. KLINT, 11455` och `Maria Garcia Lopez` → `M. LOPEZ, 11455`. Prefix som `af` och `von` försvinner alltså.
  - Kända titlar och suffix (`Dr.`, `Jr.`, `II` med flera) räknas inte som namn. Det är också vårt antagande (se 3.0).
  - Antagandet beskriver dagens beteende i `etikett()` (`src/kunder.ts`). Om verksamheten svarar på SF29 med något annat ändras antagandet, testfallen och koden.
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

Alla fyra är åtgärdade den 16 december 2026:

| Test | Brist | Åtgärd |
|---|---|---|
| `tests/e2e/pris.spec.ts`, "momsen visas på kvittot" | Förväntade sig det felaktiga värdet 72,96 kr | Förväntar sig nu 65,14 kr enligt kravet (US2-R1), se 3.1 |
| `tests/enhet/pris.test.ts`, "momsen räknas på beloppet" | Räknade ut det förväntade värdet med samma formel som koden | Ersatt av US2-T9, US2-T10 och US2-T11, med värden räknade för hand ur kravet |
| `tests/enhet/pris.test.ts`, "noll kassar går inte att beställa" | Gick igenom även om inget fel kastades | Kräver nu att felet `OGILTIGT_ANTAL` kastas |
| `tests/enhet/bestallningar.test.ts` | Testade bara sin egen mock | Testar nu den riktiga `Bestallningar.lagg` med fejkad betaltjänst och kontrollerar beloppet 608,00 kr och status `BETALD` |

Ett svagt test är kvar: "en beställning går att summera" kontrollerar bara att resultatet finns.
