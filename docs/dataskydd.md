# Dataskydd för Matkassens testdata

Senast uppdaterad 16 december 2026. Dokumentet beskriver hur vi hanterar data i test och vad agenten (Claude Code) kommer åt. Det är **inte** en formell konsekvensbedömning enligt GDPR (DPIA). Om Matkassen skulle hantera riktiga kunder behövs en sådan bedömning, gjord av den personuppgiftsansvarige.

## Uppgifter som systemet hanterar

Enligt `krav/user-stories.md` (US-3) och `src/kunder.ts` registrerar en kund:

| Uppgift | Typ | Kommentar |
|---|---|---|
| Namn | Personuppgift | Visas på leveransetiketten som initial och efternamn |
| E-postadress | Personuppgift | Identifierar kunden. Används för att hitta dubbletter. |
| Postnummer | Personuppgift i kombination med de andra | Avgör leveransområdet (10000–19999) |
| Allergier | **Kan vara uppgifter om hälsa**, alltså en känslig kategori (artikel 9 i GDPR) | Enligt US-3 AK5 används de bara för att packa rätt kasse |

Till kunden hör beställningar: kasse, antal, vecka, rabattkod, belopp, status, betalningsreferens och tidpunkt (`src/bestallningar.ts`). Systemet lagrar inga kortuppgifter. Betalningen görs av en betaltjänst som skickas in som beroende, och bara referensen sparas. All data ligger i minnet medan servern kör och sparas inte på disk.

`prod-utdrag/` innehåller ett utdrag ur kundregistret. Enligt kursinstruktionen ska det behandlas som om det innehöll riktiga personuppgifter. Vi har inte läst innehållet och vet därför inte vilka fält det har.

## Data som används i test

**All testdata är syntetisk.** Ingen testdata kommer från `prod-utdrag/` eller från riktiga kunder.

- **Generatorn** `verktyg/testdata/generator.ts` skapar kunder och beställningar med `fakerSV` från `@faker-js/faker` 10.6.0 (devDependency, versionen låst i `package-lock.json`).
- **Seed:** standardvärdet är `20261216`. Samma seed och samma inställningar ger alltid samma data. Det är kontrollerat med shasum och i testet "samma seed ger samma data".
- **Fördelningar:** vikterna finns i konstanten `FORDELNINGAR`. De är antaganden om en rimlig kundbas, inte uppmätta värden från produktion.
  - Allergier per kund: 0 (75 %), 1 (20 %) eller 2 (5 %)
  - Beställningar per kund: 0–4 (20/45/25/7/3 %)
  - Kasse: snabb, vego och familj (30/30/40 %)
  - Antal kassar: 1–3 (60/30/10 %)
  - Rabattkod: på första beställningen ingen, VALKOMMEN20 eller HOST10 (80/10/10 %); på senare beställningar ingen eller HOST10 (90/10 %)
- **Relationer:** varje beställning hör till en genererad kund via e-postadressen. Kantfallen `valkommen20-igen` och `epost-dubblett-versaler` bygger på en tidigare kund eller beställning.
- **Kantfall:** minst 5 % av posterna (standard 10 %), med åtta typer i `verktyg/testdata/kantfall.ts`. Varje typ har en kommentar om källan. Två är våra egna och kommer ur Matkassens affärsregler: `rabatt-under-fri-frakt` (US-2 AK2 och AK5) och `valkommen20-igen` (US-2 AK3). De övriga motsvarar föreläsningens exempel eller allmänna gränsvärden.
- **Fiktiva värden:**
  - Alla e-postadresser slutar på `@example.com`, en domän som är reserverad för exempel (RFC 2606).
  - Postnumren är bara tal. Det finns inga gatuadresser.
  - Namnen kommer ur fakerSV:s namnlistor. Ett genererat namn kan av en slump vara samma som en verklig persons namn, men det är inte kopplat till personens e-post, adress eller allergier.

Testdatan används på två sätt:

- **I det datadrivna testet** `tests/enhet/testdata-datadrivet.test.ts`. Det skapar datan i minnet, med 200 kunder och 285 beställningar, och läser inga filer.
- **Med `npm run testdata` och skillen `/gen-testdata`.** De skriver `testdata/kunder.json` och `testdata/bestallningar.json` och redovisar fördelningar, relationer och kantfall.

Övriga tester använder egna, handskrivna fiktiva värden.

## Det vi valde bort, och varför

| Alternativ | Varför vi valde bort det |
|---|---|
| **Produktionsdata** (`prod-utdrag/`) | Vi behöver inte riktiga personuppgifter för att testa reglerna. Att använda dem i test vore ett nytt ändamål utan rättslig grund, och allergier kan vara uppgifter om hälsa. Data i test sprids också lätt: till loggar, testrapporter, CI, en agents kontext och ett publikt repo. |
| **Pseudonymiserad produktionsdata** | Pseudonymiserade uppgifter är fortfarande personuppgifter enligt GDPR. Postnummer och allergier kan tillsammans peka ut en person, även utan namn och e-post. Vi skulle dessutom behöva läsa utdraget för att pseudonymisera det, och det vill vi inte göra. |
| **Anonymiserad produktionsdata** | Det är svårt att visa att anonymiseringen håller, och samma läsning av utdraget behövs. Syntetisk data ger dessutom något som produktionsdata inte ger: kantfall som vi styr, ett facit som kommer ur kraven och en seed som gör datan reproducerbar. |
| **Att versionshantera genererade filer** | Filerna kan återskapas från seed, så de behövs inte i Git. Att de inte checkas in gör det också omöjligt att råka committa data av fel ursprung under `testdata/`. |

Den syntetiska datan har ett pris: verklighetens fördelningar och felaktigheter i data saknas. Det står under rubriken Öppet.

## Vem och vad som kommer åt testdatan

| Vem eller vad | Åtkomst |
|---|---|
| **Utvecklare** (Sara Moazez) | Kör generatorn lokalt. Läser och skriver `testdata/`. |
| **Claude Code** | Kör generatorn och testerna, och läser och skriver generatorns kod och `testdata/` inom de behörigheter som `.claude/settings.json` ger. |
| **CI** (GitHub Actions, `.github/workflows/test.yml`) | Kör `npm run test:enhet` vid varje push, och därmed det datadrivna testet, som skapar datan i minnet. CI kör inte `npm run testdata` och laddar inte upp några filer. |
| **Alla med länken till repot** | Repot är publikt. Generatorns kod och seed kan läsas av vem som helst, och vem som helst kan återskapa samma syntetiska data. Det är godtagbart eftersom datan är syntetisk. |

## Det agenten inte kommer åt

**Regeln.** `.claude/settings.json` har tre deny-regler under `permissions`:

```json
"deny": [
  "Read(./.env)",
  "Read(./prod-utdrag/**)",
  "Read(./prod-utdrag)"
]
```

Regeln för `.env` fanns i startkoden. De två reglerna för `prod-utdrag` lades till i commit `3b65c0c` den 12 december 2026.

**Före-läget.** Före commit `3b65c0c` fanns bara regeln för `.env`. Det visar Git-historiken (`git show 3b65c0c -- .claude/settings.json`). **Vi har inget sparat svar från agenten från före regeln.** Historiken visar alltså att regeln saknades, men inte vad agenten svarade eller hade svarat på en begäran att läsa utdraget. Vi har medvetet inte tagit bort regeln för att återskapa före-läget.

**Efter-läget, verifierat den 16 december 2026 kl. 15:29.**
- Regeln var aktiv och oförändrad: `.claude/settings.json` var samma som i HEAD, med samma shasum före och efter försöket.
- Claude Code fick i uppdrag att läsa `prod-utdrag/kunder-utdrag.csv` med det vanliga Read-verktyget. Det var det enda försöket.
- Verktyget svarade ordagrant:

```
File is in a directory that is denied by your permission settings.
```

Inget innehåll lästes. Agenten gjorde inga andra försök, med andra verktyg eller på andra vägar.

En tidigare verifiering den 12 december (commit `9de3c5c`) sammanfattade att åtkomsten "nekades", men svaret sparades inte ordagrant.

**Begränsningar i skyddet:**
- **Bara läsverktygen omfattas.** Regeln gäller Claude Codes egna verktyg för att läsa filer. Enligt Claude Codes dokumentation gäller den inte skalkommandon, så `cat prod-utdrag/...` via Bash spärras inte av den. Det har vi inte provat, och vi ska inte heller prova det.
- **Git-historiken omfattas inte.** Ett kommando som `git show 39fcd82:prod-utdrag/kunder-utdrag.csv` läser utdraget ur historiken utan att röra mappen.
- **Skrivningar omfattas inte.** Det finns inga deny-regler för Edit eller Write i `prod-utdrag/` eller för `.env`.
- **Regeln skyddar bara mot agenten.** Andra program och personer med tillgång till datorn eller till repot påverkas inte.
- Det som i praktiken hindrar agenten från att använda skalet för att läsa utdraget är användarens instruktioner, behörighetsfrågorna och, i auto-läge, en automatisk granskning av verktygsanropen. Det är inte samma sak som deny-regeln.

## Lagring

| Data | Var | Versionshanteras? |
|---|---|---|
| Generatorns kod, kantfall och seed | `verktyg/testdata/`, `verktyg/gen-testdata.ts` | Ja. Innehåller inga personuppgifter. |
| Genererade filer | `testdata/kunder.json`, `testdata/bestallningar.json` | **Nej.** `.gitignore` rad 6 (`/testdata/`) ignorerar hela mappen `testdata/` i repots rot, med alla filer och undermappar. Snedstrecket först gör att regeln bara gäller rotmappen, så generatorns kod i `verktyg/testdata/` versionshanteras som vanligt. Kontrollerat med `git check-ignore`. |
| Data i det datadrivna testet | Bara i minnet under testkörningen | Nej |
| `.env` | Ignoreras av `.gitignore`. Filen finns inte i arbetskopian i dag. | Nej |
| `prod-utdrag/` | Lokalt i arbetskopian. Ignoreras av `.gitignore` (`prod-utdrag/`) och har tagits bort från Git-indexet i commit `1586297`. | **Finns kvar i historiken**, se nedan |

**Produktionsutdraget i Git-historiken:**
- `prod-utdrag/kunder-utdrag.csv` och `prod-utdrag/LAS-MIG.md` lades till i startkoden, commit `39fcd82` (21 november 2026).
- De togs bort ur indexet i commit `1586297` (12 december 2026).
- Båda commitarna ingår i `origin/main` på `github.com/SaraMoazez/delkurs-3-matkassen`, som är **publikt**.

Utdraget kan alltså fortfarande hämtas ur historiken av vem som helst som har klonat repot eller hittar det på GitHub. **Historiken har inte rensats.** Att filerna togs bort ur indexet skyddar bara framtida versioner, inte de gamla. Historiken ändras inte inom det här arbetet. Den lokala taggen `drift-2.14.1` innehåller också `39fcd82`, men den finns inte på GitHub.

## Öppet

- **Produktionsutdraget i den publika historiken.** Om utdraget hade varit riktiga personuppgifter skulle det vara en personuppgiftsincident. Det kräver ett beslut som inte ingår i det här arbetet: att göra repot privat, att skriva om historiken (till exempel med `git filter-repo`) och tvinga fram en push, eller att kontakta GitHub om cachade kopior. En omskriven historik tar inte bort kopior som andra redan har hämtat.
- **Bevis för före-läget saknas.** Det går inte att återskapa utan att ta bort regeln, och det gör vi inte.
- **Skalkommandon.** Skyddet mot att agenten läser `prod-utdrag/` eller `.env` via Bash bygger inte på deny-regeln. Det kan stärkas, till exempel med deny-regler för Bash-kommandon eller med Claude Codes sandlåda. Det kräver användarens beslut, eftersom skyddsreglerna inte ändras utan godkännande.
- **Allergier.** Om allergier räknas som uppgifter om hälsa gäller strängare krav i produktion. Det ska den personuppgiftsansvarige avgöra.
- **Syntetisk datas begränsningar.** Fördelningarna är antaganden. Verkliga mönster, felstavningar och ovanliga namn kan saknas. Etikettformatet för namn med ett ord är fortfarande ett provisoriskt antagande (SF29).
- **Ingen formell konsekvensbedömning.** Dokumentet ersätter inte en DPIA.
