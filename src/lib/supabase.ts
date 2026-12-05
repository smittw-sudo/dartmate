// Lokale versie — geen Supabase, gebruikt Express backend op poort 3002
import type { PlayerProfile, GameRecord, ActiveGameState } from '../data/types'

const BASE_URL = typeof window !== 'undefined'
  ? (window.location.port === '5173' ? 'http://localhost:3002' : '')
  : 'http://localhost:3002'

async function api<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`)
  return res.json()
}

// ── Auth (mock) ───────────────────────────────────────────────────────────────

const LOCAL_USER = { id: 'local-user', email: 'thuis@dartmate.app' }

export const supabase = {
  auth: {
    getSession: async () => ({ data: { session: { user: LOCAL_USER } }, error: null }),
    getUser: async () => ({ data: { user: LOCAL_USER }, error: null }),
    onAuthStateChange: (cb: (event: string, session: unknown) => void) => {
      setTimeout(() => cb('SIGNED_IN', { user: LOCAL_USER }), 0)
      return { data: { subscription: { unsubscribe: () => {} } } }
    },
    signInWithPassword: async (_: unknown) => ({ data: { user: LOCAL_USER }, error: null }),
    signUp: async (_: unknown) => ({ data: { user: LOCAL_USER }, error: null }),
    signOut: async () => ({ error: null }),
  },
}

export async function signUp(_email: string, _password: string) {
  return { data: { user: LOCAL_USER }, error: null }
}
export async function signIn(_email: string, _password: string) {
  return { data: { user: LOCAL_USER }, error: null }
}
export async function signOut() {
  return { error: null }
}
export async function getSession() {
  return { data: { session: { user: LOCAL_USER } }, error: null }
}

// ── Player profiles ───────────────────────────────────────────────────────────

function rowToProfile(row: Record<string, unknown>): PlayerProfile {
  return {
    id: row.id as string,
    name: row.name as string,
    nickname: (row.nickname as string | null) ?? undefined,
    bio: (row.bio as string | null) ?? undefined,
    avatarUrl: (row.avatar_url as string | null) ?? undefined,
    createdAt: row.created_at as string,
    stats: (typeof row.stats === 'string' ? JSON.parse(row.stats) : row.stats) as PlayerProfile['stats'],
    preferredDoubles: (typeof row.preferred_doubles === 'string' ? JSON.parse(row.preferred_doubles) : row.preferred_doubles) as Record<number, number>,
  }
}

export async function fetchProfiles(): Promise<PlayerProfile[]> {
  const rows = await api<Record<string, unknown>[]>('/api/profiles')
  return rows.map(rowToProfile)
}

export async function upsertProfile(profile: PlayerProfile): Promise<void> {
  await api(`/api/profiles/${profile.id}`, {
    method: 'PUT',
    body: JSON.stringify({
      id: profile.id,
      name: profile.name,
      nickname: profile.nickname ?? null,
      bio: profile.bio ?? null,
      avatar_url: profile.avatarUrl ?? null,
      created_at: profile.createdAt,
      stats: JSON.stringify(profile.stats),
      preferred_doubles: JSON.stringify(profile.preferredDoubles),
    }),
  })
}

export async function deleteProfile(id: string): Promise<void> {
  await api(`/api/profiles/${id}`, { method: 'DELETE' })
}

// ── Games ─────────────────────────────────────────────────────────────────────

function rowToGame(row: Record<string, unknown>): GameRecord {
  return {
    id: row.id as string,
    gameType: row.game_type as GameRecord['gameType'],
    format: row.format as GameRecord['format'],
    startingScore: row.starting_score as number,
    date: row.date as string,
    duration: row.duration as number,
    playerIds: (typeof row.player_ids === 'string' ? JSON.parse(row.player_ids) : row.player_ids) as string[],
    teams: row.teams ? (typeof row.teams === 'string' ? JSON.parse(row.teams) : row.teams) as string[][] : null,
    legs: (typeof row.legs === 'string' ? JSON.parse(row.legs) : row.legs) as GameRecord['legs'],
    winnerId: row.winner_id as string | null,
    isComplete: row.is_complete === 1 || row.is_complete === true,
    pausedState: null,
    legsToWinSet: row.legs_to_win_set as number,
    setsToWin: row.sets_to_win as number,
    countForH2H: (row.count_for_h2h === 1 || row.count_for_h2h === true) ?? true,
    playerStartingScores: row.player_starting_scores
      ? (typeof row.player_starting_scores === 'string' ? JSON.parse(row.player_starting_scores) : row.player_starting_scores) as Record<string, number>
      : undefined,
  }
}

export async function fetchGames(): Promise<GameRecord[]> {
  const rows = await api<Record<string, unknown>[]>('/api/games')
  return rows.map(rowToGame)
}

export async function upsertGame(game: GameRecord): Promise<void> {
  await api(`/api/games/${game.id}`, {
    method: 'PUT',
    body: JSON.stringify({
      id: game.id,
      game_type: game.gameType,
      format: game.format,
      starting_score: game.startingScore,
      date: game.date,
      duration: game.duration,
      player_ids: JSON.stringify(game.playerIds),
      teams: game.teams ? JSON.stringify(game.teams) : null,
      legs: JSON.stringify(game.legs),
      winner_id: game.winnerId,
      is_complete: game.isComplete,
      legs_to_win_set: game.legsToWinSet,
      sets_to_win: game.setsToWin,
      count_for_h2h: game.countForH2H ?? true,
      player_starting_scores: game.playerStartingScores ? JSON.stringify(game.playerStartingScores) : null,
    }),
  })
}

export async function deleteGame(id: string): Promise<void> {
  await api(`/api/games/${id}`, { method: 'DELETE' })
}

export async function updateGameH2HFlag(gameId: string, countForH2H: boolean): Promise<void> {
  await api(`/api/games/${gameId}/h2h`, {
    method: 'PATCH',
    body: JSON.stringify({ count_for_h2h: countForH2H }),
  })
}

// ── Paused games ──────────────────────────────────────────────────────────────

export async function fetchPausedGames(): Promise<ActiveGameState[]> {
  return api<ActiveGameState[]>('/api/paused')
}

export async function upsertPausedGame(state: ActiveGameState): Promise<void> {
  await api(`/api/paused/${state.gameId}`, {
    method: 'PUT',
    body: JSON.stringify(state),
  })
}

export async function removePausedGame(gameId: string): Promise<void> {
  await api(`/api/paused/${gameId}`, { method: 'DELETE' })
}
