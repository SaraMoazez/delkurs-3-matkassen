# Matkassen

Övningsprojekt för delkursen **Testning och kvalitet med AI**.

Matkassen är en liten tjänst där kunder registrerar sig och beställer matkassar
som levereras på tisdagar. Koden fungerar, men du har ärvt den av ett team som
hade bråttom. Under delkursen tar du reda på hur väl den egentligen är testad.

## Kom igång

Du behöver Node 22 eller senare, git och Claude Code.

```
npm install
npm test
```

Du ska se att alla tester är gröna.

## Kommandon

| Kommando                      | Vad det gör                                                       |
| ----------------------------- | ----------------------------------------------------------------- |
| `npm start`                   | Startar servern på http://localhost:3000                          |
| `npm test`                    | Kör enhets- och integrationstester                                |
| `npm run test:enhet`          | Kör bara enhetstesterna                                           |
| `npm run test:integration`    | Kör bara integrationstesterna                                     |
| `npm run test:e2e`            | Kör e2e-testerna i en webbläsare (Playwright)                     |
| `npm run test:instabila`      | Kör testerna som teamet stängde av                                |
| `npm run test:mutation`       | Kör mutationstest på `src/pris.ts`                                |
| `npm run test:tackning`       | Kör testerna och visar hur stor del av koden de kör               |
| `npm run fordelning`          | Visar hur testerna fördelar sig på nivåerna                       |
| `npm run fordelning -- --tid` | Kör också varje nivå och visar körtid och resultat (rapport, ingen grind) |
| `npm run upprepa -- 20 <fil>` | Kör en testfil 20 gånger och räknar röda körningar                |
| `npm run logg -- <sökord>`    | Söker i loggarna i incident/ och visar träffarna i tidsordning    |
| `npm run matning -- 3`        | Kör uppgifterna i matning/uppgifter.json 3 gånger med Claude Code |
| `npm run spar -- <spårfil>`   | Skriver ut ett sparat sessionsspår, en rad per steg               |
| `npm run typecheck`           | Typkontroll                                                       |
| `npm run lint`                | Kodstandard                                                       |

Första gången du kör e2e-testerna behöver Playwright en webbläsare:

```
npx playwright install chromium
```

## Mappar

| Mapp                | Innehåll                                                    |
| ------------------- | ----------------------------------------------------------- |
| `krav/`             | User stories med acceptanskriterier                         |
| `openapi.yaml`      | API-kontraktet                                              |
| `src/`              | Koden                                                       |
| `public/`           | Beställningssidan                                           |
| `tests/enhet`       | Enhetstester                                                |
| `tests/integration` | Tester mot API:et                                           |
| `tests/e2e`         | Tester genom webbsidan                                      |
| `tests/instabila`   | Tester som "ibland blir röda" och därför togs ur `npm test` |
| `incident/`         | Loggar från en natt då något gick fel                       |
| `prod-utdrag/`      | Ett utdrag ur kundregistret som blev kvar i repot           |
