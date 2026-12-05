# DartMate

Dart-scorer voor de iPad. Draait lokaal op de iMac thuis, zonder internet of online diensten.

## Wat erin zit

- **501, 301 en 101** met double-out, en **Cricket Countdown** (20 tot en met 10 en Bull)
- **Dubbels** (koppels) en een **competitie** met onderlinge stand
- **Training**: twaalf oefeningen, een dagtraining en persoonlijke records per speler
- **Spelers** met statistieken, gemiddelden, uitgooipercentage en favoriete dubbels
- **Uitgooisuggesties** die na elke pijl worden bijgewerkt
- **Geschiedenis** van alle potjes, en gepauzeerde potjes die je later afmaakt

## Opbouw

```
dartmate/                 (map op de iMac: ~/thuisapps/dartmate)
├── frontend/             deze repository: React-app
├── backend/server.cjs    Express-server met SQLite, poort 3002
├── data/dartmate.db      database (spelers, potjes, training)
├── start.command         app starten
└── setup.command         eenmalig installeren en bouwen
```

Een kopie van de server en de startscripts staat in deze repository in `lokaal/`.
De database en `backend/.env` (wachtwoord) staan niet in git.

## Gebruik

1. Eenmalig: dubbelklik `setup.command`. Dat installeert de server en bouwt de app.
2. Starten: dubbelklik `start.command`. De browser opent http://localhost:3002.
   Laat het Terminal-venster open zolang je speelt.
3. Herstarten vanuit Terminal:

   ```
   kill $(lsof -ti tcp:3002); sleep 1; open ~/thuisapps/dartmate/start.command
   ```

Op de iPad open je `http://<ip-van-de-imac>:3002` in Safari en kies je
"Zet op beginscherm". Buiten de iMac vraagt de app om het wachtwoord uit
`backend/.env` (`WACHTWOORD=...`).

## Na een wijziging in de app

```
cd frontend
npm install
npm run build
```

Herstart daarna de server. De nieuwe versie verschijnt na één keer verversen.

## Spelregels

**X01**: beide spelers beginnen op de startscore en gooien om de beurt drie pijlen.
Je moet precies op nul eindigen, met de laatste pijl op een dubbel of de bull.
Kom je onder nul of op 1 uit, dan vervalt de beurt (bust).

**Cricket Countdown**: gooi de getallen 20 tot en met 10 en de bull op volgorde dicht.
Elk getal heeft drie treffers nodig: enkel telt 1, dubbel 2, triple 3.
Wie als eerste alles dicht heeft, wint.

**Gebroken**: verliest de speler die het potje begon, dan is hij gebroken.
Dat wordt bijgehouden in de statistieken.

## Techniek

React 18 en TypeScript, Vite, Tailwind CSS 4, Zustand, Framer Motion.
De server gebruikt Express en better-sqlite3.
