# Testplan US-3: Registrera kund

Förväntade resultat kommer från US-3 i `krav/user-stories.md` och från felkoderna i `openapi.yaml`, som är en del av kontraktet. I kolumnen Varför står ibland hur koden beter sig i dag, men bara för att bedöma sannolikheten.

## Risker

S = sannolikhet, K = konsekvens, båda 1–3. Riskvärde = S × K (1–9). Prio 1 är högst. Lika riskvärde avgörs av högst K, därefter lägst id.

| Prio | Id | Kategori | Risk | Drabbar | Hur det märks | S | K | Riskvärde (S × K) | Varför |
|---|---|---|---|---|---|---|---|---|---|
| 1 | R2 | Teknik | Etiketten kraschar eller blir fel för namn som inte består av "förnamn efternamn" | Kund och packeri | 500 vid utskrift, eller ingen eller fel etikett, och kassen kan hamna fel | 3 | 3 | 9 | Ett ensamt namn eller en tabb mellan namnen ger i dag `TypeError`, och en kasse utan etikett kan inte levereras. |
| 2 | R7 | Säkerhet | Allergier och kontaktuppgifter kan läsas av vem som helst via `GET /kunder/{id}` | Kund | Hälsodata läcker, vilket bryter mot AK5 och sannolikt GDPR | 3 | 3 | 9 | Det finns ingen inloggning och kundnumren går i följd, så det räcker att gissa ett id. |
| 3 | R5 | Data | Gränsen för leveransområdet blir fel (10–19) | Kund och verksamhet | Kunder utanför området godkänns eller kunder inom området avvisas | 2 | 3 | 6 | Det är lätt att göra fel vid en gräns, och en leverans som inte kan göras kostar pengar. |
| 4 | R11 | Teknik | Trasig eller oväntad JSON (t.ex. `allergier` som sträng) ger 500 eller tappar data utan att säga till | Klient och kund | Allergier försvinner, och kunden får fel kasse | 2 | 3 | 6 | Det är oklart hur API:et ska ta emot fältet, och tappade allergier kan vara farligt för kunden. |
| 5 | R1 | Teknik | Fel HTTP-status för `EPOST_FINNS` (kontraktet säger 409) | Klienter som läser status | Klienten tolkar svaret som felaktig indata i stället för att adressen redan finns | 3 | 2 | 6 | Koden skickar i dag 400 för alla registreringsfel, så avvikelsen finns redan. |
| 6 | R4 | Data | Postnummer som skrivs med mellanslag (`114 55`) avvisas | Ny kund | Kunden får `OGILTIGT_POSTNUMMER` för ett postnummer som är rätt, och registreringen avbryts | 3 | 2 | 6 | Det är vanligt att skriva postnummer så, och formatet är inte bestämt. |
| 7 | R3 | Data | Samma e-post registreras två gånger med olika versaler eller mellanslag | Kund | Två kundkonton för samma person, och `VALKOMMEN20` kan användas igen | 2 | 2 | 4 | Det beror på hur jämförelsen normaliserar adressen, och kravet säger inget om det. |
| 8 | R10 | Användning | En felkod visas utan begriplig text i webbgränssnittet | Ny kund | Kunden ser "Något gick fel" | 2 | 2 | 4 | Gränssnittet har en egen lista med texter för felkoderna, och den kan sakna en kod. |
| 9 | R12 | Data | Ogiltigt namn, ogiltig e-post eller ogiltigt postnummer godkänns | Kund och verksamhet | Etikett utan namn, meddelanden som inte når kunden, kasse som inte kan levereras | 2 | 2 | 4 | Valideringen bygger på några få villkor som lätt blir för tillåtande, och felet märks först när kassen packas eller levereras. |
| 10 | R6 | Data | Kundnummer krockar eller återanvänds | Kund | En beställning hamnar på fel kund | 1 | 3 | 3 | Numren räknas upp i minnet och börjar om när servern startas om. |
| 11 | R13 | Användning | En kund med giltiga uppgifter kan inte registrera sig | Ny kund och verksamhet | Kunden får ett fel i stället för ett kundnummer och kan inte beställa | 1 | 3 | 3 | Huvudflödet är enkelt och redan testat, men går det sönder kommer inga nya kunder in. |
| 12 | R8 | Säkerhet | Med `EPOST_FINNS` kan man ta reda på om en adress är kund | Kund | En utomstående kan testa adresser och se vilka som är registrerade | 3 | 1 | 3 | Det följer av kravet. Skadan är liten men verklig. |
| 13 | R9 | Användning | Kunden får bara veta ett fel i taget när flera uppgifter är fel | Ny kund | Kunden måste skicka formuläret flera gånger | 3 | 1 | 3 | Det är irriterande men stoppar inte registreringen. |

## Testfall

Fall märkta **gräns** testar ett gränsvärde.

| Id | Risk | Indata | Förväntat resultat |
|---|---|---|---|
| T1 | R13 (AK1) | namn `Anna Svensson`, e-post `anna@example.com`, postnummer `11455` | 201, kunden skapas och har ett kundnummer (`id`) |
| T2 | R6 | Två giltiga registreringar med olika e-post | Båda skapas och får **olika** kundnummer |
| T3 | R12 (AK2) | namn `""` | 400 `NAMN_SAKNAS` |
| T4 | R12 (AK2) | namnfältet saknas | 400 `NAMN_SAKNAS` |
| T5 | R12 (AK2) | namn `"   "` | **OSÄKER** (F1): räknas bara blanksteg som att namnet saknas? |
| T6 | R12 (AK2) | e-post `anna`, `anna@`, `@example.com` | 400 `OGILTIG_EPOST` |
| T7 | R12, R13 (AK2) | e-post `anna@example`, `an na@example.com` | **OSÄKER** (F2): vilka adresser räknas som giltiga? |
| T8 | R12 (AK2) gräns | postnummer `1145` (4 siffror) | 400 `OGILTIGT_POSTNUMMER` |
| T9 | R12 (AK2) gräns | postnummer `114555` (6 siffror) | 400 `OGILTIGT_POSTNUMMER` |
| T10 | R12 (AK2) | postnummer `1145a`, `""` | 400 `OGILTIGT_POSTNUMMER` |
| T11 | R4 | postnummer `114 55` | **OSÄKER** (F3) |
| T12 | R5 gräns | postnummer `09999` | 400 `UTANFOR_LEVERANSOMRADE` |
| T13 | R5 gräns | postnummer `10000` | 201, kunden skapas |
| T14 | R5 gräns | postnummer `19999` | 201, kunden skapas |
| T15 | R5 gräns | postnummer `20000` | 400 `UTANFOR_LEVERANSOMRADE` |
| T16 | R1 | Samma e-post som en befintlig kund | 409 `EPOST_FINNS` (enligt openapi.yaml) |
| T17 | R3 | `Anna@Example.com` när `anna@example.com` redan finns | **OSÄKER** (F4) |
| T18 | R3 | `" anna@example.com "` när `anna@example.com` redan finns | **OSÄKER** (F4) |
| T19 | R3 | Registrering som avvisas med `EPOST_FINNS` | Ingen ny kund skapas, och samma e-post kan inte registreras senare |
| T20 | R9 | namn `""`, e-post `x`, postnummer `x` | **OSÄKER** (F5): ett fel, och i så fall vilket, eller alla? |
| T21 | R11 (AK5) | allergier `["nötter","gluten"]` | Kunden skapas och allergierna sparas för packningen |
| T22 | R11 (AK5) | allergifältet saknas | Kunden skapas utan allergier |
| T23 | R11 | allergier `"nötter"` (en sträng, inte en lista) | **OSÄKER** (F6): ska det avvisas eller tolkas? |
| T24 | R7 (AK5) | `GET /kunder/{id}` utan inloggning, för en kund med allergier | **OSÄKER** (F7). Enligt AK5 ska allergierna bara användas för packningen, så de bör inte synas här. |
| T25 | R2 (AK6) | `Anna Svensson`, `11455` | Etiketten blir `A. SVENSSON, 11455` |
| T26 | R2 (AK6) | `Åsa Öberg`, `12630` | Etiketten blir `Å. ÖBERG, 12630` |
| T27 | R2 (AK6) | `Anna Maria Svensson`, `11455` | Etiketten blir `A. SVENSSON, 11455` |
| T28 | R2 | `Cher`, `11455` (ett ord) | **OSÄKER** (F8). Etiketten får i alla fall inte krascha. |
| T29 | R2 | `Anna af Klint` | **OSÄKER** (F8): `A. KLINT` eller `A. AF KLINT`? |
| T30 | R2 | `anna svensson` (små bokstäver) | Etiketten blir `A. SVENSSON, …` |
| T31 | R11 | Trasig JSON i kroppen | 400 med felkod. **OSÄKER** (F9): `OGILTIG_JSON` står inte i kontraktet. |
| T32 | R10 | E2e: samma e-post två gånger via formuläret | Kunden ser en begriplig text om att adressen redan finns, inte "Något gick fel" |
| T33 | R10 | E2e: postnummer `20000` via formuläret | Kunden ser en text om att vi inte levererar dit |
| T34 | R8 | Samma e-post två gånger | **OSÄKER** (F10): är det acceptabelt att svaret avslöjar att adressen finns? |

## Frågor till verksamheten

- **F1:** Räknas ett namn som bara består av blanksteg som att namnet saknas? Ska blanksteg i början och slutet tas bort?
- **F2:** Vilka e-postadresser räknas som giltiga? Måste domänen innehålla en punkt? Får adressen innehålla mellanslag?
- **F3:** Ska postnummer med mellanslag (`114 55`) godkännas och sparas utan mellanslaget?
- **F4:** Räknas `Anna@Example.com` och `anna@example.com` som samma adress? Och adresser som bara skiljer sig i blanksteg i början och slutet?
- **F5:** När flera uppgifter är fel, ska kunden få alla fel på en gång eller bara ett? Och i så fall vilket först?
- **F6:** I vilket format anges allergier: fri text, en lista eller fasta val? Vad ska hända med felaktigt format?
- **F7:** Vem får se en kunds allergier och kontaktuppgifter? Ska `GET /kunder/{id}` kräva inloggning och lämna bort allergierna?
- **F8:** Hur ska etiketten se ut när kunden bara har ett namn, eller ett efternamn i flera ord (`af Klint`, `Garcia Lopez`)?
- **F9:** Ska `OGILTIG_JSON` in i kontraktet?
- **F10:** Är det acceptabelt att registreringen avslöjar att en e-postadress redan är kund, eller ska svaret vara neutralt?

## Att börja med

R1 (fel status för `EPOST_FINNS`) och R2 (etiketten kraschar för ett ensamt namn eller en tabb) syns redan i koden. Därför bör T16 och T28 skrivas först. T16 kommer att gå rött tills statusen ändras till 409.

## Granskning av agentens testplan

Granskningen genomfördes med kursens fem kontrollfrågor.

### Identifierade brister
- Flera testfall har ännu inget bestämt förväntat resultat.
- Testnivå saknas för testfallen.
- Antaganden om format och validering behöver skiljas från uttryckliga krav.
- T31 behöver kontrolleras mot R11 och API-kontraktet.

### Styrkor
- Riskerna är indelade i fyra kategorier.
- Riskerna har bedömts med skalan 1–3.
- Leveransområdets båda gränser testas.
- Oklara krav har markerats som OSÄKER och samlats som frågor.