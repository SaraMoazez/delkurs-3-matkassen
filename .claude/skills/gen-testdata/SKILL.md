---
name: gen-testdata
description: Skapar syntetisk testdata för Matkassen med CLI-generatorn och redovisar fördelningar, relationer och kantfall. Använd när testdata behövs eller ska granskas.
---

Skapa syntetisk testdata för Matkassen med generatorn. Argument: $ARGUMENTS

Argumenten är valfria och skickas vidare till CLI:t:
`--seed <tal>` (standard 20261216), `--antal <kunder>` (standard 200),
`--kantfall <andel>` (0,05–0,5, standard 0,1) och `--bara-rapport` (skriver inga filer).

Regler:

- Läs aldrig något i prod-utdrag/ eller .env. All data ska komma från generatorn.
- Skapa inte testdata för hand och skriv inte egna skript som genererar data. Använd bara CLI:t.
- Ändra inte generatorn, kantfallen eller testerna i det här steget.
- Filerna hamnar i testdata/kunder.json och testdata/bestallningar.json. Committa dem inte.

Gör så här:

1. Kör `npm run testdata -- $ARGUMENTS`.
2. Om kommandot avslutas med ett fel eller en kontroll visar FEL: rapportera felet ordagrant och sluta.
3. Kontrollera med `git status --short --untracked-files=all` att inga filer under testdata/ syns. Om de syns: säg det och sluta.
4. Svara med:
   - seed, antal kunder och antal beställningar
   - en tabell per fördelning där målet jämförs med utfallet. Ange avvikelser över 5 procentenheter och säg att små datamängder ger större avvikelser.
   - relationerna och deras kontroller
   - kantfallen per typ, med andelen totalt och vilka som är egna och vilka som kommer från föreläsningens exempel
   - var filerna skrevs, och att samma seed alltid ger samma data
