'use strict'
// Migratie: haalt bestaande data uit Supabase en slaat op in lokale SQLite
const fs = require('fs')
const path = require('path')
const Database = require(path.join(__dirname, 'backend', 'node_modules', 'better-sqlite3'))

let SUPABASE_URL = process.env.SUPABASE_URL
let SUPABASE_KEY = process.env.SUPABASE_KEY

// .env.local wijst naar de lokale backend; de originele Supabase-URL staat in .env
for (const file of ['.env.local', '.env']) {
  const envFile = path.join(__dirname, 'frontend', file)
  if (!fs.existsSync(envFile)) continue
  fs.readFileSync(envFile, 'utf8').split('\n').forEach(line => {
    const [k, ...v] = line.split('=')
    if (!k) return
    const key = k.trim(); const val = v.join('=').trim()
    if (key === 'VITE_SUPABASE_URL' && val.includes('supabase.co') && !SUPABASE_URL) SUPABASE_URL = val
  })
}

if (!SUPABASE_KEY) {
  console.error('❌ Geen SUPABASE_KEY. Gebruik de service_role-sleutel (Supabase → Settings → API);')
  console.error('   de anon-sleutel geeft door de beveiliging (RLS) geen data terug.')
  process.exit(1)
}

if (!SUPABASE_URL || SUPABASE_URL.includes('localhost')) {
  console.error('❌ Geen Supabase URL gevonden. Voeg SUPABASE_URL en SUPABASE_KEY toe als omgevingsvariabelen.')
  process.exit(1)
}

// Een JWT-sleutel draagt zijn rol in de payload; de anon-sleutel ziet door RLS niets
if (SUPABASE_KEY.startsWith('eyJ')) {
  let role = null
  try { role = JSON.parse(Buffer.from(SUPABASE_KEY.split('.')[1], 'base64url').toString()).role } catch {}
  if (role !== 'service_role') {
    console.error(`❌ Dit is de ${role || 'onbekende'}-sleutel, niet de service_role-sleutel.`)
    console.error('   Neem in Supabase → Project Settings → API Keys de sleutel met het label service_role.')
    process.exit(1)
  }
}

const DB_PATH = path.join(__dirname, 'data', 'dartmate.db')
if (!fs.existsSync(path.dirname(DB_PATH))) fs.mkdirSync(path.dirname(DB_PATH), { recursive: true })
const db = new Database(DB_PATH)
db.pragma('foreign_keys = OFF')

async function fetchAll(table) {
  const url = `${SUPABASE_URL}/rest/v1/${table}?select=*&limit=10000`
  const res = await fetch(url, {
    headers: { 'apikey': SUPABASE_KEY, ...(SUPABASE_KEY.startsWith('eyJ') ? { 'Authorization': `Bearer ${SUPABASE_KEY}` } : {}), 'Range': '0-9999' }
  })
  if (!res.ok) throw new Error(`Fout bij ${table}: ${res.status} ${await res.text()}`)
  return res.json()
}

async function migrate() {
  console.log('🔄 Migratie starten vanuit Supabase...\n')
  const [profiles, games, paused] = await Promise.all([
    fetchAll('player_profiles'),
    fetchAll('games'),
    fetchAll('paused_games').catch(() => []),
  ])
  console.log(`📦 Data opgehaald: ${profiles.length} spelers, ${games.length} potjes, ${paused.length} pauze\n`)

  const insertProfiles = db.prepare(`INSERT OR REPLACE INTO player_profiles
    (id, user_id, name, nickname, bio, avatar_url, created_at, stats, preferred_doubles)
    VALUES (?, 'local-user', ?, ?, ?, ?, ?, ?, ?)`)
  const runProfiles = db.transaction(rows => rows.forEach(r => insertProfiles.run(
    r.id, r.name, r.nickname ?? null, r.bio ?? null, r.avatar_url ?? null,
    r.created_at,
    typeof r.stats === 'string' ? r.stats : JSON.stringify(r.stats ?? {}),
    typeof r.preferred_doubles === 'string' ? r.preferred_doubles : JSON.stringify(r.preferred_doubles ?? {})
  )))
  runProfiles(profiles)

  const insertGame = db.prepare(`INSERT OR REPLACE INTO games
    (id, user_id, game_type, format, starting_score, date, duration, player_ids, teams, legs, winner_id, is_complete, legs_to_win_set, sets_to_win, count_for_h2h, player_starting_scores)
    VALUES (?, 'local-user', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
  const runGames = db.transaction(rows => rows.forEach(r => insertGame.run(
    r.id, r.game_type, r.format, r.starting_score ?? 501, r.date,
    r.duration ?? 0,
    typeof r.player_ids === 'string' ? r.player_ids : JSON.stringify(r.player_ids ?? []),
    r.teams ? (typeof r.teams === 'string' ? r.teams : JSON.stringify(r.teams)) : null,
    typeof r.legs === 'string' ? r.legs : JSON.stringify(r.legs ?? []),
    r.winner_id ?? null,
    r.is_complete ? 1 : 0,
    r.legs_to_win_set ?? 3, r.sets_to_win ?? 1,
    r.count_for_h2h !== false ? 1 : 0,
    r.player_starting_scores ? (typeof r.player_starting_scores === 'string' ? r.player_starting_scores : JSON.stringify(r.player_starting_scores)) : null
  )))
  runGames(games)

  if (paused.length) {
    const insertPaused = db.prepare(`INSERT OR REPLACE INTO paused_games (game_id, user_id, state, paused_at)
      VALUES (?, 'local-user', ?, ?)`)
    const runPaused = db.transaction(rows => rows.forEach(r => insertPaused.run(
      r.game_id,
      typeof r.state === 'string' ? r.state : JSON.stringify(r.state),
      r.paused_at || new Date().toISOString()
    )))
    runPaused(paused)
  }

  console.log('✅ Migratie klaar!\n   Start de app nu met: ./start.command')
}

migrate().catch(e => { console.error('❌ Migratie mislukt:', e.message); process.exit(1) })
