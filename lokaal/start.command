#!/bin/bash
cd "$(dirname "$0")"

# Draait als achtergrondtaak (LaunchAgent nl.smarthome.dartmate): herstart die en open de browser.
if launchctl print "gui/$(id -u)/nl.smarthome.dartmate" >/dev/null 2>&1; then
  echo "Achtergrondtaak gevonden, ik herstart hem."
  launchctl kickstart -k "gui/$(id -u)/nl.smarthome.dartmate"
  sleep 2; open http://localhost:3002; exit 0
fi

if [ ! -d "backend/node_modules" ]; then
  echo "❌ Backend niet geïnstalleerd. Voer eerst setup.command uit."
  echo "Druk op Enter om te sluiten..."
  read
  exit 1
fi

if [ ! -d "frontend/dist" ]; then
  echo "⚠️  Frontend nog niet gebouwd. Even bouwen..."
  cd frontend
  npm install && npm run build
  cd ..
fi

(sleep 2 && open http://localhost:3002) &

echo "🎯 DartMate starten op http://localhost:3002"
echo "   Druk Ctrl+C om te stoppen"
echo ""
node backend/server.cjs
