# Testresultat före och efter rättning

## 1. Syfte och testmetod

**Syfte.** Dokumentet visar att samma kravbaserade enhetstester gick från röda till gröna när tre fel i produktionskoden rättades. Testerna ändrades inte mellan körningarna. Det som ändrades var bara produktionskoden.

**Testmetod**
- Testerna är enhetstester i `tests/enhet/`. Varje test har ett testfalls-id från `docs/teststrategi.md`, till exempel `US2-T9`.
- De förväntade värdena är räknade ur kraven i `krav/user-stories.md`, inte med produktionskoden:
  - Momsdelen av ett belopp inklusive 12 % moms är `belopp × 12 / 112`, avrundat till närmaste öre (US-2 AK6, AK7).
  - Frakten är 0 kr från och med 800 kr, annars 59 kr (US-2 AK5).
  - Bryttiden är söndag kl. 23.59 veckan före leveransveckan (US-1 AK3, US-4 AK2). Tiderna i testerna anges i svensk tid med tidszon, `+01:00` för vintertid och `+02:00` för sommartid.
- Testfall som är markerade `OSÄKER` i strategin är inte implementerade. Det gäller US1-T8, US4-T5 och US4-T6.
- Inget test använder `test.fails`, `skip` eller `todo`. Det är kontrollerat med `grep` i `tests/enhet/`.

**Två slags bevis.** Dokumentet skiljer på dem:

| Typ | Vad det är |
|---|---|
| **Verifierat** | Körningar som gjordes när dokumentet skrevs, den 16 december 2026. De går att upprepa med kommandona i avsnitt 8. |
| **Tidigare rapportering** | Den första körningen, när testerna skrevs. Den rapporterades under arbetet, men utskriften sparades inte i någon fil. |

## 2. Före-resultat

### Tidigare rapportering, inte sparad

När de nya testerna hade skrivits gav `npm run test:enhet` 7 röda och 12 gröna tester av 19. Utskriften finns inte sparad i repot. Det fanns inga loggfiler eller rapporter från vitest, och `test-results/` innehåller bara e2e-resultat. Den här körningen kan därför inte styrkas i efterhand, utan har ersatts av den återskapade körningen nedan.

### Verifierat: återskapad före-körning

Före-körningen återskapades utan att något i repot ändrades:

- **Produktionskoden** togs från commit `a6a98c3`, som är koden före rättningen. Rättningen var inte committad när dokumentet skrevs. Den packades upp i en separat katalog med `git archive a6a98c3 src package.json tsconfig.json`.
- **Testerna** kopierades från arbetskopian. Alla fyra testfilerna i `tests/enhet/` jämfördes byte för byte med `cmp` och var identiska med dem som körs i efter-resultatet.
- **Körningen:** `vitest run`, med samma testfiler (`tests/enhet/**/*.test.ts`), Node v24.19.0, den 16 december 2026.

Resultat:

```
 Test Files  2 failed | 2 passed (4)
      Tests  7 failed | 12 passed (19)
```

Antalet stämmer med den tidigare rapporteringen: 7 röda och 12 gröna.

**De sju röda testerna**, med värden ur vitests utskrift:

| Test | Förväntat enligt kravet | Faktiskt (koden före rättning) |
|---|---|---|
| `US1-T9, US4-T7: måndag 00.00.00 svensk tid är efter bryttiden` | `false` | `true` |
| `US1-T10, US4-T8: måndag 00.30 svensk vintertid är efter bryttiden` | `false` | `true` |
| `US1-T11, US4-T9: måndag 01.30 svensk sommartid är efter bryttiden` | `false` | `true` |
| `US2-T9: av 608,00 kr för en vegokasse med frakt är 65,14 kr moms` | `momsOre: 6514` | `momsOre: 7296` |
| `US2-T10: två snabbkassar kostar 800,00 kr, varav 85,71 kr moms` | `attBetalaOre: 80000`, `momsOre: 8571` | `attBetalaOre: 85900`, `momsOre: 10308` |
| `US2-T11: en vegokasse med VALKOMMEN20 ger rätt belopp på kvittot` | `momsOre: 5338` | `momsOre: 5978` |
| `US2-T5: två snabbkassar (exakt 800 kr) får fri frakt` | `fraktOre: 0`, `attBetalaOre: 80000` | `fraktOre: 5900`, `attBetalaOre: 85900` |

## 3. Vilka fel testerna avslöjade

| Fel | Risk | Röda tester | Orsak i koden före rättning |
|---|---|---|---|
| **Bryttiden räknades i UTC i stället för svensk tid.** Beställning och avbokning godtogs upp till 1 h (vintertid) eller 2 h (sommartid) efter bryttiden. | US1-R1, US4-R1 (grundfel G1) | US1-T9, US1-T10, US1-T11, som också gäller US4-T7–T9 | `bryttid()` i `src/leverans.ts` returnerade måndag 00:00 **UTC** |
| **Momsen räknades som 12 % av beloppet** i stället för som momsdelen av ett pris inklusive moms. Kvittot visade för hög moms. | US2-R1 | US2-T9, US2-T10, US2-T11 | `momsDel()` i `src/pris.ts` räknade `belopp × 12 / 100` |
| **Fri frakt gällde först över 800 kr**, inte vid exakt 800 kr | US2-R2 | US2-T5, US2-T10 | `frakt()` i `src/pris.ts` jämförde med `>` i stället för `>=` |

US2-T10 avslöjade två fel på en gång: fel frakt gav fel belopp att betala, och fel momsformel gav fel moms.

## 4. Ändringar i produktionskoden

Bara två filer ändrades: `src/leverans.ts` och `src/pris.ts`. Ändringarna syns med `git diff a6a98c3 -- src`.

**`src/pris.ts`**

```diff
-  if (summaEfterRabattOre > FRI_FRAKT_FRAN_ORE) {
+  if (summaEfterRabattOre >= FRI_FRAKT_FRAN_ORE) {
```

```diff
-  return Math.round((beloppOre * MOMS_PROCENT) / 100);
+  return Math.round((beloppOre * MOMS_PROCENT) / (100 + MOMS_PROCENT));
```

**`src/leverans.ts`**

`bryttid()` räknar nu måndagens midnatt i svensk tid (`Europe/Stockholm`) i stället för i UTC. Tidsskillnaden mot UTC hämtas med `Intl.DateTimeFormat`, som finns i Node, så inga beroenden har tillkommit. Funktionerna `arForeBryttid()` och `mandagIVecka()` är oförändrade.

```diff
 export function bryttid(vecka: string): Date {
-  return mandagIVecka(vecka);
+  const mandagUtc = mandagIVecka(vecka);
+  return new Date(mandagUtc.getTime() - svenskTidsskillnadMs(mandagUtc));
 }
```

Rättningen innehåller ett val i en fråga som verksamheten inte har besvarat (SF2 i strategin). Kunden kan beställa och avboka till och med söndag 23.59.59. Det är samma tolkning som koden hade tidigare, bara i svensk tid. Om svaret på SF2 blir att sista sekunden är 23.58.59 behöver `bryttid()` ändras.

## 5. Efter-resultat

**Verifierat.** Körningen gjordes i arbetskopian den 16 december 2026 kl. 13.19, med Node v24.19.0.

| Kommando | Resultat |
|---|---|
| `npm run test:enhet` | `Test Files  4 passed (4)`, `Tests  19 passed (19)` |
| `npm run test:integration` | `Test Files  1 passed (1)`, `Tests  4 passed (4)` |
| `npm run lint` | Avslutades med kod 0, inga fel |
| `npm run typecheck` | Avslutades med kod 0, inga fel |

## 6. Före och efter

Samma testfiler, oförändrade, kördes mot koden före och efter rättningen.

| Test | Före rättning | Efter rättning |
|---|---|---|
| `US1-T9, US4-T7: måndag 00.00.00 svensk tid är efter bryttiden` | Rött | Grönt |
| `US1-T10, US4-T8: måndag 00.30 svensk vintertid är efter bryttiden` | Rött | Grönt |
| `US1-T11, US4-T9: måndag 01.30 svensk sommartid är efter bryttiden` | Rött | Grönt |
| `US2-T9: av 608,00 kr för en vegokasse med frakt är 65,14 kr moms` | Rött | Grönt |
| `US2-T10: två snabbkassar kostar 800,00 kr, varav 85,71 kr moms` | Rött | Grönt |
| `US2-T11: en vegokasse med VALKOMMEN20 ger rätt belopp på kvittot` | Rött | Grönt |
| `US2-T5: två snabbkassar (exakt 800 kr) får fri frakt` | Rött | Grönt |
| Övriga 12 enhetstester | Gröna | Gröna |
| **Totalt** | **7 röda, 12 gröna (19)** | **19 gröna (19)** |

**Övriga 12 tester, gröna både före och efter:**

- **Bryttid:** `US1-T7, US4-T4` (23.58.59, före bryttiden)
- **Pris:**
  - `US2-T6` (frakt för en familjekasse)
  - "två vegokassar kostar 1 098 kr"
  - "noll kassar går inte att beställa"
  - "20 procent rabatt på en vegokasse är 109,80 kr"
  - "frakten är 59 kr för små beställningar och fri för stora"
  - "en beställning går att summera"
- **Leverans:**
  - "vecka 46 år 2026 börjar måndag 9 november"
  - "det går att beställa på fredagen men inte på onsdagen i leveransveckan"
- **Beställningar:** "kunden debiteras när beställningen läggs"
- **Kunder:**
  - "en ny kund får ett kundnummer"
  - "etiketten visar initial, efternamn och postnummer"

## 7. Slutsats

**Testerna visar:**

1. **Testerna kan hitta verkliga fel.** De sju testerna var röda mot den gamla koden. Varje rött test pekade på en avvikelse från ett uttryckligt krav: US-1 AK3, US-4 AK2 och US-2 AK5–AK7.
2. **Rättningen löste just de felen.** Samma testfiler, byte för byte, blev gröna efter ändringar i två produktionsfiler. Inga tester ändrades, togs bort eller markerades för att bli gröna.
3. **Inga regressioner.** De 12 tester som var gröna före rättningen var fortfarande gröna efter den. Integrationstesterna (4 av 4), lint och typkontroll gick också igenom.

**Testerna visar inte:**

- **Sista sekunden före bryttiden.** Kravet är oklart (SF2), och US1-T8, US4-T5 och US4-T6 är inte implementerade.
- **Avrundning vid exakt ett halvt öre.** Kravet är oklart (SF15).
- **Att HTTP-anropen ger rätt statuskod vid bryttiden.** Det ska testas på integrationsnivå (US1-T12, US4-T10), och de testerna är inte skrivna än.
- **E2e-testerna i själva före/efter-jämförelsen.** Jämförelsen gäller bara enhetstesterna.

**Tillägg efter rättningen, samma dag.** E2e-testet "momsen visas på kvittot" i `tests/e2e/pris.spec.ts` förväntade sig det gamla, felaktiga värdet 72,96 kr. Det verifierades:
- `npm run test:e2e` gav 13 gröna och 1 rött. Det röda var momstestet.
- Testets förväntade värde rättades till 65,14 kr, räknat ur kravet: 608,00 kr × 12 / 112.
- `npm run test:e2e` gav därefter 14 av 14 gröna.

Ingen produktionskod ändrades i det steget.

## 8. Så upprepar man körningarna

**Före-resultatet.** Koden från `a6a98c3` körs mot dagens tester i en separat katalog:

```
F=<tom katalog>
git archive a6a98c3 src package.json tsconfig.json | tar -x -C $F
mkdir -p $F/tests && cp -R tests/enhet $F/tests/enhet
ln -s "$PWD/node_modules" $F/node_modules
printf "import { defineConfig } from 'vitest/config';\nexport default defineConfig({ test: { include: ['tests/enhet/**/*.test.ts'] } });\n" > $F/vitest.config.ts
(cd $F && ./node_modules/.bin/vitest run)
```

**Efter-resultatet.** I repot:

```
npm run test:enhet
npm run test:integration
npm run lint
npm run typecheck
```

**Begränsning.** Testerna och rättningen var inte committade när dokumentet skrevs. Först när båda är committade går före- och efter-körningarna att upprepa från historiken, oberoende av den här arbetskopian.
