#!/bin/bash
cd "$(dirname "$0")"

echo "🎯 DartMate — Data importeren vanuit Supabase"
echo "================================================"
echo ""

if [ ! -d "backend/node_modules" ]; then
  echo "❌ Voer eerst setup.command uit."
  echo "Druk op Enter om te sluiten..."
  read
  exit 1
fi

echo "Plak de geheime sleutel van het Supabase-project 'dartmate'."
echo "Te vinden in: Project Settings → API Keys → service_role (begint met eyJ...)"
echo "of secret key (begint met sb_secret_...). Je ziet niets verschijnen tijdens het plakken."
echo ""
read -s -p "Sleutel: " KEY
echo ""
KEY="$(echo "$KEY" | tr -d '[:space:]')"
case "$KEY" in
  eyJ*|sb_secret_*) ;;
  *) echo "❌ Dit lijkt geen geheime sleutel (moet beginnen met eyJ of sb_secret_)."
     echo "Druk op Enter om te sluiten..."; read; exit 1;;
esac
echo ""
SUPABASE_KEY="$KEY" node migrate.cjs

echo ""
echo "Druk op Enter om dit venster te sluiten..."
read
