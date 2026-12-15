---
name: testplan
description: Tar fram risker och testfall för en user story i Matkassen. Använd när en user story ska testplaneras.
---

Ta fram en testplan för user storyn $ARGUMENTS i krav/user-stories.md.

Läs kraven och den kod som kraven gäller. Ändra inga filer.

1. Lista riskerna: vad kan gå fel, för vem, och hur märks det? Dela in dem i teknik, data, säkerhet och användning.
2. Bedöm varje risk med sannolikhet 1–3 och konsekvens 1–3, och skriv en mening om varför.
3. Lista indata som har gränser, och ange gränsvärdena.
4. Föreslå testfall. Varje testfall har ett id, en riskreferens, indata och ett bestämt förväntat resultat. Det förväntade resultatet ska komma ur kravet. Räkna inte ut det med koden.
5. Markera med OSÄKER det du inte kan avgöra ur kraven, och skriv vilken fråga verksamheten behöver svara på.

Svara med två tabeller, Risker och Testfall, och avsluta med listan Frågor till verksamheten.