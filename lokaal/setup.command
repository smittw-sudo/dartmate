#!/bin/bash
cd "$(dirname "$0")"

echo "🎯 DartMate — Installatie"
echo "================================"

echo ""
echo "📦 Backend dependencies installeren..."
cd backend
npm install
cd ..

echo ""
echo "📦 Frontend dependencies installeren..."
cd frontend
npm install
echo ""
echo "🔨 Frontend bouwen..."
npm run build
cd ..

echo ""
echo "✅ Installatie klaar!"
echo ""
echo "Volgende stappen:"
echo "  1. (Optioneel) Data importeren: dubbelklik migrate.command"
echo "  2. App starten: dubbelklik start.command"
echo ""
echo "Druk op Enter om dit venster te sluiten..."
read
