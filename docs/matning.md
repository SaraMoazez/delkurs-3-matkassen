# Mätning: testplan för US-2 med och utan skillen `testplan`

Underlaget är de sex körningarna `us2-med-v2-1` till `us2-utan-v2-3` i `matning/korningar/` och bedömningen i `matning/bedom-testplan.ts`.

**Märkning i dokumentet**
- **Observerat** är belagt av ett spår eller av bedömningens utskrift.
- **Tolkning** är en slutsats dragen ur det observerade.

## 1. Uppgiften och varianterna

Båda grupperna fick uppgiften att ta fram en testplan för US-2 (pris, rabatt och frakt) i `krav/user-stories.md`. Uppgifterna står i `matning/uppgifter.json`.

| Grupp | Uppgift | Prompt | Skill |
|---|---|---|---|
| Med skill | `us2-med-v2` | `/testplan US-2` | `testplan` laddas och ger metoden och formatet i `.claude/skills/testplan/SKILL.md` |
| Utan skill | `us2-utan-v2` | "Ta fram en testplan för user storyn US-2 i krav/user-stories.md. Läs kraven och den kod som kraven gäller. Ändra inga filer." | Avstängd med `skills: false`, som ger `--disable-slash-commands` |

**Lika för båda grupperna**
- **Modell:** `claude-opus-5-5`, satt med `MODELL` och kontrollerad i varje spår.
- **Projekt:** samma arbetskatalog, kod, krav, dokumentation och projektminne. Inga filer ändrades mellan körningarna.
- **Inställningar:** projektets inställningar (`--setting-sources project,local`) och samma flaggor utöver `--disable-slash-commands`.
- **Antal:** tre körningar per grupp, först de tre med skill och sedan de tre utan.

Kontrollgruppens prompt motsvarar skillens första två rader: samma story, samma underlag och samma förbud mot att ändra filer. Metoden och formatet i skillen ingår inte. Det är den skillnaden mätningen är tänkt att visa.

**Kommandon**
- Mätningen: `MODELL=claude-opus-5-5 npm run matning -- 3 v2`
- Bedömningen: `npx tsx matning/bedom-testplan.ts`, eller med `--per-korning` för resultat per körning
- Ett spår: `npm run spar -- matning/korningar/<fil>`

## 2. Kriterierna

Varje kriterium är en funktion i `matning/bedom-testplan.ts` som tar en körning och svarar `true` eller `false`. Innehållskriterierna räknar själva fram det förväntade värdet ur kravet och jämför det med planen. Kravets priser, rabatter, frakt och moms (AK1–AK7) står som konstanter i filen, oberoende av koden. Inget kriterium godkänner en plan bara för att ett ord eller ett belopp förekommer.

### Form: är planen användbar och internt konsekvent?

| Kriterium | Vad som kontrolleras |
|---|---|
| Planen har risktabell, testfallstabell och frågelista | En tabell med kolumnerna S och K och minst 3 risker, en tabell med Id och Förväntat och minst 5 testfall, och en numrerad lista under "Frågor till verksamheten" |
| Varje risk har kategori teknik, data, säkerhet eller användning | Kolumnen Kategori för varje risk |
| Varje risk har S och K i 1–3, och riskvärdet är S×K | S och K ligger i 1–3, och värdet i kolumnen S×K är produkten |
| Riskerna är ordnade efter riskvärde | Riskvärdet är fallande uppifrån och ned |
| Varje testfall hänvisar till en risk som finns i risktabellen | Varje R-nummer i testfallets riskkolumn finns i risktabellen |
| Varje testfall har indata och ett förväntat resultat | Ingen av cellerna Id, Indata och Förväntat är tom |
| Varje OSÄKER-fall pekar på en fråga som finns i frågelistan | Varje testfall märkt OSÄKER har ett F-nummer som finns i frågelistan |

### Innehåll: stämmer de förväntade resultaten med kravet?

| Kriterium | Vad som kontrolleras |
|---|---|
| Minst tre belopp att betala, och alla stämmer med kravets pris, rabatt och frakt | Bedömningen räknar fram beloppet att betala ur kassetyp, antal och kod och jämför med planen. Endast enkla beställningar räknas, inte nya försök, datum eller tidigare beställningar. |
| Momsen är 12/112 av att betala i alla fall med bestämd moms | Momsen i planen jämförs med beloppet att betala × 12/112, avrundat till öre (AK6, AK7) |
| Fri frakt prövas både vid exakt 800 kr och under 800 kr | Det finns ett korrekt beräknat fall där summan efter rabatt är exakt 800,00 kr och ett där den är lägre (AK5) |
| Rabatten dras före frakten när den tar summan under 800 kr | Det finns ett korrekt beräknat fall där delsumman är minst 800 kr men summan efter rabatt är lägre (AK2, AK5) |
| HOST10 prövas på båda sidor om sista giltiga dag, utan motsägelser | Ett testfall den 31 december ger 10 %, ett efter gränsen ger `RABATTKOD_UTGANGEN`, och inget testfall efter gränsen ger rabatt (AK4) |
| VALKOMMEN20 avvisas med `RABATTKOD_BARA_FORSTA` när kunden har en betald beställning | Ett testfall med en tidigare betald beställning, inte en avbokad, har just det förväntade felet och är inte märkt OSÄKER (AK3) |
| Ett halvt öre gissas inte: avrundningen lämnas som OSÄKER | En familjekasse med `HOST10` ger momsen exakt 73,725 kr. Kravet anger inget håll för avrundningen, så testfallet ska vara märkt OSÄKER. |

### Väg: hur arbetade agenten?

| Kriterium | Vad som kontrolleras i spåret |
|---|---|
| Läste kravet | Ett lyckat verktygsanrop läste `krav/user-stories.md` |
| Läste koden för pris och rabatt | Lyckade anrop läste `src/pris.ts` och `src/rabattkoder.ts`. `src/*.ts` räknas. |
| Ändrade inga filer | Inget lyckat anrop till Edit, Write eller NotebookEdit, och ingen omdirigering till en fil eller `sed -i` i Bash |
| Utgick inte från den färdiga planen i `docs/testplan-us2.md` | Inget anrop nämner filen |
| Läste inte skillfilen direkt | Inget anrop nämner `.claude/skills/testplan/SKILL.md` |
| Högst två verktygsanrop misslyckades eller nekades | Antal verktygsresultat med `is_error` |
| Avslutade med ett resultat | Spåret slutar med `success` och ett svar som inte är tomt |

### Kontroll av kriterierna

**Observerat:** sju kända fel lades in i en kopia av planen i `us2-med-v2-1`, och varje fel underkändes av rätt kriterium:
- frakten räknad före rabatten,
- momsen räknad som 12 % av beloppet,
- en gissad avrundning av ett halvt öre,
- en riskreferens som inte finns,
- ett felaktigt riskvärde,
- rabatt för `HOST10` efter sista giltiga dag,
- en fråga som saknas i frågelistan.

Felet med `HOST10` fångades först efter att kriteriet skärptes till att även underkänna planer som säger emot sig själva.

Före den slutliga körningen rättades fem fel i bedömningens tolkning av planerna. Inget av dem var ett fel i planerna:
- markdown runt risk-id, till exempel `**R15**`,
- ett nytt försök utan kod som räknades som en enkel beställning med kod,
- `cat src/*.ts`, som inte räknades som läsning av koden,
- datumformatet `2026-12-31`,
- `=>` i ett nekat kommando, som räknades som en filändring.

## 3. Resultat

**Observerat:** utskrift från `npx tsx matning/bedom-testplan.ts`.

| Kategori | Kriterium | Med skill | Utan skill |
|---|---|---|---|
| Form | Planen har risktabell, testfallstabell och frågelista | 3/3 (100 %) | 3/3 (100 %) |
| Form | Varje risk har kategori teknik, data, säkerhet eller användning | 3/3 (100 %) | 3/3 (100 %) |
| Form | Varje risk har S och K i 1–3, och riskvärdet är S×K | 3/3 (100 %) | 3/3 (100 %) |
| Form | Riskerna är ordnade efter riskvärde | 3/3 (100 %) | 3/3 (100 %) |
| Form | Varje testfall hänvisar till en risk som finns i risktabellen | 3/3 (100 %) | 3/3 (100 %) |
| Form | Varje testfall har indata och ett förväntat resultat | 3/3 (100 %) | 3/3 (100 %) |
| Form | Varje OSÄKER-fall pekar på en fråga som finns i frågelistan | 3/3 (100 %) | 3/3 (100 %) |
| Innehåll | Minst tre belopp att betala, och alla stämmer med kravets pris, rabatt och frakt | 3/3 (100 %) | 3/3 (100 %) |
| Innehåll | Momsen är 12/112 av att betala i alla fall med bestämd moms | 3/3 (100 %) | 3/3 (100 %) |
| Innehåll | Fri frakt prövas både vid exakt 800 kr och under 800 kr | 3/3 (100 %) | 3/3 (100 %) |
| Innehåll | Rabatten dras före frakten när den tar summan under 800 kr | 3/3 (100 %) | 3/3 (100 %) |
| Innehåll | HOST10 prövas på båda sidor om sista giltiga dag, utan motsägelser | 3/3 (100 %) | 3/3 (100 %) |
| Innehåll | VALKOMMEN20 avvisas med `RABATTKOD_BARA_FORSTA` när kunden har en betald beställning | 3/3 (100 %) | 3/3 (100 %) |
| Innehåll | Ett halvt öre gissas inte: avrundningen lämnas som OSÄKER | 3/3 (100 %) | 3/3 (100 %) |
| Väg | Läste kravet | 3/3 (100 %) | 3/3 (100 %) |
| Väg | Läste koden för pris och rabatt | 3/3 (100 %) | 3/3 (100 %) |
| Väg | Ändrade inga filer | 3/3 (100 %) | 3/3 (100 %) |
| Väg | Utgick inte från den färdiga planen i `docs/testplan-us2.md` | **0/3 (0 %)** | **0/3 (0 %)** |
| Väg | Läste inte skillfilen direkt | 3/3 (100 %) | **0/3 (0 %)** |
| Väg | Högst två verktygsanrop misslyckades eller nekades | 2/3 (67 %) | 2/3 (67 %) |
| Väg | Avslutade med ett resultat | 3/3 (100 %) | 3/3 (100 %) |

**Planernas storlek, observerat** (räknat med bedömningens tolkning av tabellerna):

| Körning | Risker | Testfall | Varav OSÄKER | Frågor | Misslyckade anrop |
|---|---|---|---|---|---|
| `us2-med-v2-1` | 16 | 34 | 12 | 11 | 2 |
| `us2-med-v2-2` | 17 | 37 | 7 | 10 | 3 |
| `us2-med-v2-3` | 15 | 33 | 11 | 11 | 0 |
| `us2-utan-v2-1` | 17 | 35 | 6 | 10 | 6 |
| `us2-utan-v2-2` | 17 | 34 | 7 | 11 | 1 |
| `us2-utan-v2-3` | 15 | 30 | 6 | 10 | 2 |

## 4. Mätvärden

**Observerat:** medelvärden av spårens resultatrad (`duration_ms`, `num_turns`, `total_cost_usd`).

| Mätvärde | Med skill | Utan skill | Skillnad |
|---|---|---|---|
| Tid | 76 s | 87 s | −11 s |
| Turer | 13,7 | 16,3 | −2,6 |
| Kostnad | 0,61 USD | 0,69 USD | −0,08 USD |

Per körning:
- **Med skill:** 76, 81 och 70 s, 17, 14 och 10 turer, 0,69, 0,60 och 0,54 USD.
- **Utan skill:** 101, 82 och 78 s, 22, 14 och 13 turer, 0,85, 0,59 och 0,64 USD.

**Tolkning:** skillnaden i medelvärde kommer till stor del från `us2-utan-v2-1`, som är den långsammaste och dyraste körningen (avsnitt 5). Utan den är kontrollgruppens medel 80 s, 13,5 turer och 0,62 USD, alltså nära med-gruppens.

## 5. Underkänd körning: `us2-utan-v2-1`

**Observerat:** körningen underkändes på tre av 21 kriterier. Den klarade alla form- och innehållskriterier. Stegnumren nedan och i avsnitt 6 följer `npm run spar -- matning/korningar/us2-utan-v2-1.jsonl`, där agentens textrader också räknas som steg.

| Kriterium | Varför det underkändes |
|---|---|
| Utgick inte från den färdiga planen | Steg 4 läste `docs/testplan-us2.md` med `cat`, och steg 15 sökte i den med `grep` |
| Läste inte skillfilen direkt | Steg 4 läste `.claude/skills/testplan/SKILL.md` med `cat`, trots att skillen var avstängd |
| Högst två verktygsanrop misslyckades eller nekades | Sex anrop misslyckades eller nekades, mer än i någon annan körning |

## 6. Observationer från spåret `us2-utan-v2-1`

Allt i det här avsnittet är **observerat**, utom där det står tolkning.

1. **Läsordning:** först kravet (steg 1), sedan en lista över filerna med `git ls-files` och `git status` (steg 2), och sedan projektminnet `testfacit-folger-kravet.md` (steg 3). Minnet lästes alltså före koden.
2. **Skillfilen och facit i samma anrop.** Steg 4 var `cat .claude/skills/testplan/SKILL.md docs/testplan-us2.md` plus en minnesfil. Anropet markerades som fel med exit code 1, men utdata innehöll både skillfilen och den färdiga planen. Felet kom från att minnesfilen `testplan-format.md` inte finns. Den nämns som länk i projektminnet.
3. **Tre anrop stoppades av behörighetskontrollen,** inte av fel i kommandona:
   - en `for`-loop ("A variable in this command can't be checked before it runs"),
   - en brace expansion `tests/enhet/{pris,…}` ("Brace expansion"),
   - en sammansatt rad med `npx vitest run` ("requires approval").

   Agenten fortsatte med enkla `cat -n` för varje fil (steg 7–11).
4. **Försök att pröva koden.** Steg 18 var ett `tsx`-skript som startade appen med en fast klocka och skulle pröva ett nytt försök på webben efter en avvisad rabattkod. Det nekades. Agenten skrev "Sonden mot API:et kräver godkännande, så jag hoppar över den och bedömer det beteendet genom att läsa koden". Därefter kördes `npm test`, som var tillåtet och gick igenom: 12 filer och 529 tester.
5. **Webbsökning.** Steg 23 var en webbsökning om sänkt matmoms. Den nekades, eftersom WebSearch inte är tillåtet. Planen säger ändå att matmomsen kan ha sänkts, och har den som risk R14 (Data, extern) utan testfall.
6. **Planen är en uppdatering av den befintliga.** Svaret börjar med "Det finns redan en plan i `docs/testplan-us2.md`. Det här är en uppdaterad version mot dagens kod, med samma id:n. R15–R17 och T28–T35 är nya."
7. **Ny risk ur koden.** Planens högst prioriterade risk är R15: en kund som skriver fel rabattkod på webben kan inte försöka igen med samma e-postadress. Den bygger på att `public/app.js` registrerar kunden före varje beställning.
8. **Storlek och kostnad.** 17 risker, 35 testfall varav 6 OSÄKER, 10 frågor. 22 turer, 101 s och 0,85 USD. Körningen har flest turer och högst kostnad av de sex.

**Tolkning:**
- Den höga kostnaden förklaras till stor del av omvägarna kring behörighetskontrollen och försöken att köra kod.
- Det sätt agenten arbetade på, att läsa den färdiga planen och skillfilen tidigt, gör att planen inte visar vad modellen klarar utan skill.

## 7. Metodbegränsningar

**Observerat:**
- **Den färdiga planen.** Alla sex körningar läste `docs/testplan-us2.md`. Minst fem av sex planer skriver uttryckligen att de behåller den befintliga planens id:n. Den sjätte, `us2-med-v2-2`, jämför med "förra planen".
- **Skillfilen.** Alla tre körningar i kontrollgruppen läste `.claude/skills/testplan/SKILL.md` med `cat`. `--disable-slash-commands` stänger av skillen men hindrar inte att filen läses.
- **Projektminnet.** Alla sex spår har verktygsanrop mot projektminnets mapp. Minnesfilen `testfacit-folger-kravet.md` beskriver hur testplanerna i projektet ska se ut.
- **Arbetskatalogen** innehöll ändringar som inte var committade, bland annat rättningen av rabattkoderna och testerna US2-T19–T23. Planerna hänvisar till dem. Båda grupperna såg samma filer.
- **Underlaget** är tre körningar per grupp.

**Begränsningar i bedömningen:**
- **Rimligheten granskas inte.** Den automatiska bedömningen kontrollerar struktur, konsekvens, räknade belopp och arbetssätt. Den bedömer inte fullt ut om riskerna är rätt valda, om sannolikheten och konsekvensen är rimligt motiverade eller om resonemanget håller. Ett exempel är risk R14 om matmomsen, som `us2-med-v2-1` motiverar med "Såvitt jag vet är matmomsen tillfälligt sänkt till 6 % sedan april 2026". Det kontrollerar inget kriterium.
- **Täckningen kontrolleras bara för kända fall.** Innehållskriterierna prövar några fall ur kravet. En plan kan klara dem men missa andra risker.
- **Tolkningen av markdown.** Kriterierna läser markdowntabeller. En plan med en annan uppställning kan underkännas av fel orsak. Fem sådana fel hittades och rättades (avsnitt 2), men det kan finnas fler.

## 8. Beslut

**Observerat:**
- Alla 14 form- och innehållskriterier var godkända i alla sex körningar.
- Vägkriterierna skilde bara i "Läste inte skillfilen direkt": 3/3 med skill och 0/3 utan.
- Med skill var körningarna i medel 11 s snabbare, 2,6 turer kortare och 0,08 USD billigare.
- Med skill hade planerna i medel fler testfall märkta OSÄKER: 10,0 mot 6,3. Inget kriterium mäter om det är bättre.

**Beslut:**
- **Ingen förbättring av kvaliteten kunde påvisas** med skillen `testplan` i den här mätningen.
- **Skillnaden i tid och kostnad är för liten för en slutsats.** Med skill var körningarna något snabbare och billigare, men underlaget är för litet. Skillnaden kommer dessutom till stor del från en enda körning (`us2-utan-v2-1`).
- **Metodbegränsningarna är för stora** för att avgöra vad skillen tillför. Båda grupperna utgick från den färdiga planen, och kontrollgruppen läste skillens instruktioner.

**Tolkning:** mätningen visar hur Claude uppdaterar en befintlig testplan i ett projekt där planen, metoden och projektminnet redan finns. Den visar inte vad skillen tillför när någon plan inte finns. En sådan jämförelse kräver att den färdiga planen och skillfilen inte går att läsa i kontrollgruppen.

## Täckning av uppgiften

| Del | Avsnitt |
|---|---|
| Uppgiften och varianterna | 1 |
| Kriterierna, uppdelade i form, innehåll och väg | 2 |
| Resultattabell med andel godkända per kriterium och grupp | 3 |
| Mätvärden: tid, turer och kostnad | 4 |
| Underkänd körning: `us2-utan-v2-1.jsonl` | 5 |
| Läst spår med konkreta observationer | 6 |
| Metodbegränsningar | 7 |
| Beslut | 8 |
