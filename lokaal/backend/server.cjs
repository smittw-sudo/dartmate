'use strict'
const express = require('express')
const Database = require('better-sqlite3')
const path = require('path')
const fs = require('fs')
const crypto = require('crypto')

// ── Config ────────────────────────────────────────────────────────────────────

const PORT = process.env.PORT || 3002
const DB_DIR = path.join(__dirname, '..', 'data')
const DB_PATH = path.join(DB_DIR, 'dartmate.db')
const ENV_PATH = path.join(__dirname, '.env')
const FRONTEND_DIST = path.join(__dirname, '..', 'frontend', 'dist')

if (!fs.existsSync(ENV_PATH)) {
  fs.writeFileSync(ENV_PATH, `WACHTWOORD=${crypto.randomBytes(9).toString('base64url')}\n`)
  console.log('📝 .env aangemaakt in backend/ — wijzig WACHTWOORD naar eigen keuze')
}
const envVars = {}
fs.readFileSync(ENV_PATH, 'utf8').split('\n').forEach(line => {
  const [k, ...v] = line.split('=')
  if (k && k.trim()) envVars[k.trim()] = v.join('=').trim()
})
const PASSWORD = envVars.WACHTWOORD || crypto.randomBytes(9).toString('base64url')

// ── SQLite setup ──────────────────────────────────────────────────────────────

if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true })
const db = new Database(DB_PATH)
db.pragma('journal_mode = WAL')

db.exec(`
CREATE TABLE IF NOT EXISTS player_profiles (
  id TEXT PRIMARY KEY,
  user_id TEXT DEFAULT 'local-user',
  name TEXT NOT NULL,
  nickname TEXT,
  bio TEXT,
  avatar_url TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  stats TEXT NOT NULL DEFAULT '{}',
  preferred_doubles TEXT NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS games (
  id TEXT PRIMARY KEY,
  user_id TEXT DEFAULT 'local-user',
  game_type TEXT NOT NULL,
  format TEXT NOT NULL,
  starting_score INTEGER NOT NULL DEFAULT 501,
  date TEXT NOT NULL DEFAULT (datetime('now')),
  duration INTEGER NOT NULL DEFAULT 0,
  player_ids TEXT NOT NULL DEFAULT '[]',
  teams TEXT,
  legs TEXT NOT NULL DEFAULT '[]',
  winner_id TEXT,
  is_complete INTEGER NOT NULL DEFAULT 0,
  legs_to_win_set INTEGER NOT NULL DEFAULT 3,
  sets_to_win INTEGER NOT NULL DEFAULT 1,
  count_for_h2h INTEGER NOT NULL DEFAULT 1,
  player_starting_scores TEXT
);

CREATE TABLE IF NOT EXISTS training_state (
  id TEXT PRIMARY KEY,
  state TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS paused_games (
  game_id TEXT PRIMARY KEY,
  user_id TEXT DEFAULT 'local-user',
  state TEXT NOT NULL,
  paused_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`)

// ── REST API ──────────────────────────────────────────────────────────────────

const app = express()
app.use(express.json({ limit: '10mb' }))

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization')
  if (req.method === 'OPTIONS') return res.sendStatus(200)
  next()
})

// Password check for non-localhost
app.use((req, res, next) => {
  const ip = req.socket.remoteAddress || ''
  const isLocal = ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1'
  if (isLocal) return next()
  if (req.path === '/__login') return next()

  const auth = req.headers.authorization || ''
  const [type, encoded] = auth.split(' ')
  if (type === 'Basic' && encoded) {
    const decoded = Buffer.from(encoded, 'base64').toString()
    const [, pass] = decoded.split(':')
    if (pass === PASSWORD) return next()
  }

  const cookieHeader = req.headers.cookie || ''
  const sessionMatch = cookieHeader.match(/dm_session=([^;]+)/)
  if (sessionMatch) {
    const token = crypto.createHash('sha256').update(PASSWORD).digest('hex').slice(0, 16)
    if (sessionMatch[1] === token) return next()
  }

  if (req.headers.accept?.includes('text/html')) {
    return res.send(`<!DOCTYPE html>
<html lang="nl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>DartMate – Inloggen</title>
  <style>
    body{font-family:system-ui;background:#111;color:#eee;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0}
    form{background:#1a1a1a;padding:2rem;border-radius:1rem;border:1px solid #333;min-width:300px}
    h2{margin:0 0 1.5rem;font-size:1.4rem}
    input{width:100%;box-sizing:border-box;padding:.75rem;background:#222;border:1px solid #444;border-radius:.5rem;color:#eee;font-size:1rem;margin-bottom:1rem}
    button{width:100%;padding:.75rem;background:#00C853;border:none;border-radius:.5rem;color:#fff;font-size:1rem;font-weight:600;cursor:pointer}
    .err{color:#f87171;font-size:.9rem;margin-bottom:.75rem;display:none}
  </style>
</head>
<body>
  <form method="POST" action="/__login">
    <h2>🎯 DartMate</h2>
    <p id="err" class="err">Verkeerd wachtwoord</p>
    <input type="password" name="pass" placeholder="Wachtwoord" autofocus>
    <button type="submit">Inloggen</button>
  </form>
  <script>
    const params = new URLSearchParams(location.search)
    if (params.get('err')) document.getElementById('err').style.display='block'
  </script>
</body>
</html>`)
  }

  res.status(401).json({ error: 'Unauthorized' })
})

app.post('/__login', express.urlencoded({ extended: false }), (req, res) => {
  if (req.body.pass === PASSWORD) {
    const token = crypto.createHash('sha256').update(PASSWORD).digest('hex').slice(0, 16)
    res.setHeader('Set-Cookie', `dm_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=86400`)
    return res.redirect('/')
  }
  res.redirect('/?err=1')
})

// ── Player profiles ───────────────────────────────────────────────────────────

function deserializeProfile(row) {
  if (!row) return null
  return {
    ...row,
    stats: typeof row.stats === 'string' ? JSON.parse(row.stats) : row.stats,
    preferred_doubles: typeof row.preferred_doubles === 'string' ? JSON.parse(row.preferred_doubles) : row.preferred_doubles,
  }
}

app.get('/api/profiles', (req, res) => {
  const rows = db.prepare('SELECT * FROM player_profiles ORDER BY created_at ASC').all()
  res.json(rows.map(deserializeProfile))
})

app.put('/api/profiles/:id', (req, res) => {
  const p = req.body
  db.prepare(`INSERT INTO player_profiles (id, user_id, name, nickname, bio, avatar_url, created_at, stats, preferred_doubles)
    VALUES (?, 'local-user', ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      nickname = excluded.nickname,
      bio = excluded.bio,
      avatar_url = excluded.avatar_url,
      stats = excluded.stats,
      preferred_doubles = excluded.preferred_doubles`).run(
    p.id, p.name, p.nickname ?? null, p.bio ?? null, p.avatar_url ?? null,
    p.created_at || new Date().toISOString(),
    typeof p.stats === 'string' ? p.stats : JSON.stringify(p.stats ?? {}),
    typeof p.preferred_doubles === 'string' ? p.preferred_doubles : JSON.stringify(p.preferred_doubles ?? {})
  )
  res.json({ ok: true })
})

app.delete('/api/profiles/:id', (req, res) => {
  db.prepare('DELETE FROM player_profiles WHERE id = ?').run(req.params.id)
  res.json({ ok: true })
})

// ── Games ─────────────────────────────────────────────────────────────────────

function deserializeGame(row) {
  if (!row) return null
  return {
    ...row,
    is_complete: row.is_complete === 1 || row.is_complete === true,
    count_for_h2h: row.count_for_h2h === 1 || row.count_for_h2h === true,
    player_ids: typeof row.player_ids === 'string' ? JSON.parse(row.player_ids) : row.player_ids,
    teams: row.teams ? (typeof row.teams === 'string' ? JSON.parse(row.teams) : row.teams) : null,
    legs: typeof row.legs === 'string' ? JSON.parse(row.legs) : row.legs,
    player_starting_scores: row.player_starting_scores
      ? (typeof row.player_starting_scores === 'string' ? JSON.parse(row.player_starting_scores) : row.player_starting_scores)
      : null,
  }
}

app.get('/api/games', (req, res) => {
  const rows = db.prepare('SELECT * FROM games ORDER BY date DESC').all()
  res.json(rows.map(deserializeGame))
})

app.put('/api/games/:id', (req, res) => {
  const g = req.body
  db.prepare(`INSERT INTO games (id, user_id, game_type, format, starting_score, date, duration, player_ids, teams, legs, winner_id, is_complete, legs_to_win_set, sets_to_win, count_for_h2h, player_starting_scores)
    VALUES (?, 'local-user', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      game_type = excluded.game_type, format = excluded.format, starting_score = excluded.starting_score,
      date = excluded.date, duration = excluded.duration, player_ids = excluded.player_ids,
      teams = excluded.teams, legs = excluded.legs, winner_id = excluded.winner_id,
      is_complete = excluded.is_complete, legs_to_win_set = excluded.legs_to_win_set,
      sets_to_win = excluded.sets_to_win, count_for_h2h = excluded.count_for_h2h,
      player_starting_scores = excluded.player_starting_scores`).run(
    g.id, g.game_type, g.format, g.starting_score ?? 501, g.date || new Date().toISOString(),
    g.duration ?? 0,
    typeof g.player_ids === 'string' ? g.player_ids : JSON.stringify(g.player_ids ?? []),
    g.teams ? (typeof g.teams === 'string' ? g.teams : JSON.stringify(g.teams)) : null,
    typeof g.legs === 'string' ? g.legs : JSON.stringify(g.legs ?? []),
    g.winner_id ?? null,
    g.is_complete ? 1 : 0,
    g.legs_to_win_set ?? 3, g.sets_to_win ?? 1,
    g.count_for_h2h !== false ? 1 : 0,
    g.player_starting_scores ? (typeof g.player_starting_scores === 'string' ? g.player_starting_scores : JSON.stringify(g.player_starting_scores)) : null
  )
  res.json({ ok: true })
})

app.delete('/api/games/:id', (req, res) => {
  db.prepare('DELETE FROM games WHERE id = ?').run(req.params.id)
  res.json({ ok: true })
})

app.patch('/api/games/:id/h2h', (req, res) => {
  db.prepare('UPDATE games SET count_for_h2h = ? WHERE id = ?').run(req.body.count_for_h2h ? 1 : 0, req.params.id)
  res.json({ ok: true })
})

// ── Paused games ──────────────────────────────────────────────────────────────

function deserializePaused(row) {
  if (!row) return null
  return typeof row.state === 'string' ? JSON.parse(row.state) : row.state
}

app.get('/api/paused', (req, res) => {
  const rows = db.prepare('SELECT * FROM paused_games ORDER BY paused_at DESC').all()
  res.json(rows.map(deserializePaused))
})

app.put('/api/paused/:gameId', (req, res) => {
  db.prepare(`INSERT INTO paused_games (game_id, user_id, state, paused_at) VALUES (?, 'local-user', ?, ?)
    ON CONFLICT(game_id) DO UPDATE SET state = excluded.state, paused_at = excluded.paused_at`).run(
    req.params.gameId,
    JSON.stringify(req.body),
    new Date().toISOString()
  )
  res.json({ ok: true })
})

app.delete('/api/paused/:gameId', (req, res) => {
  db.prepare('DELETE FROM paused_games WHERE game_id = ?').run(req.params.gameId)
  res.json({ ok: true })
})

// ── Trainingsvoortgang ────────────────────────────────────────────────────────

app.get('/api/training', (req, res) => {
  const row = db.prepare("SELECT state FROM training_state WHERE id = 'main'").get()
  res.json(row ? JSON.parse(row.state) : null)
})

app.put('/api/training', (req, res) => {
  const t = req.body || {}
  const state = {
    history: t.history && typeof t.history === 'object' ? t.history : {},
    personalRecords: t.personalRecords && typeof t.personalRecords === 'object' ? t.personalRecords : {},
    badges: Array.isArray(t.badges) ? t.badges : [],
  }
  db.prepare(`INSERT INTO training_state (id, state, updated_at) VALUES ('main', ?, ?)
    ON CONFLICT(id) DO UPDATE SET state = excluded.state, updated_at = excluded.updated_at`).run(
    JSON.stringify(state), new Date().toISOString()
  )
  res.json({ ok: true })
})

// Serve built frontend
if (fs.existsSync(FRONTEND_DIST)) {
  app.use(express.static(FRONTEND_DIST))
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api/') || req.path === '/__login') return
    res.sendFile(path.join(FRONTEND_DIST, 'index.html'))
  })
} else {
  app.get('/', (req, res) => res.send('<h2>Bouw frontend eerst: voer setup.command uit</h2>'))
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`
🎯 DartMate draait op http://localhost:${PORT}
   Wachtwoord extern: zie backend/.env
   Database: ${DB_PATH}
`)
})
