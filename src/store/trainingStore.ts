import { create } from 'zustand';
import { DrillId, DrillResult, TrainingState, DRILL_DEFINITIONS } from '../data/trainingTypes';
import { GUEST_PLAYER_ID } from '../data/types';

// v2: per-speler history/PRs
const STORAGE_KEY = 'dartmate_training_v2';

function load(): TrainingState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw) as TrainingState;
      // Gast-data wordt nooit bewaard tussen app-sessies
      const history = { ...data.history };
      const personalRecords = { ...data.personalRecords };
      delete history[GUEST_PLAYER_ID];
      delete personalRecords[GUEST_PLAYER_ID];
      return { ...data, history, personalRecords };
    }
  } catch {}
  return { history: {}, personalRecords: {}, badges: [] };
}

// ── Opslag op de server (database) ────────────────────────────────────────────
// localStorage blijft als snelle lokale kopie; de database is de echte opslag.

const API_BASE = typeof window !== 'undefined' && window.location.port === '5173'
  ? 'http://localhost:3002'
  : '';

let serverSynced = false;

function withoutGuest(state: TrainingState): TrainingState {
  const history = { ...state.history };
  const personalRecords = { ...state.personalRecords };
  delete history[GUEST_PLAYER_ID];
  delete personalRecords[GUEST_PLAYER_ID];
  return { history, personalRecords, badges: state.badges ?? [] };
}

function pushToServer(state: TrainingState) {
  fetch(`${API_BASE}/api/training`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(withoutGuest(state)),
  }).catch(() => { /* offline: volgende keer opnieuw */ });
}

function persist(state: TrainingState) {
  const data = {
    history: state.history,
    personalRecords: state.personalRecords,
    badges: state.badges,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  if (serverSynced) pushToServer(data);
}

/** Voegt twee trainingsstanden samen zonder resultaten kwijt te raken. */
function mergeStates(a: TrainingState, b: TrainingState): TrainingState {
  const history: TrainingState['history'] = {};
  const players = new Set([...Object.keys(a.history ?? {}), ...Object.keys(b.history ?? {})]);
  for (const pid of players) {
    const ha = a.history?.[pid] ?? {};
    const hb = b.history?.[pid] ?? {};
    const drills = new Set([...Object.keys(ha), ...Object.keys(hb)]);
    const merged: Record<string, DrillResult[]> = {};
    for (const d of drills) {
      const seen = new Set<string>();
      merged[d] = [...(ha[d] ?? []), ...(hb[d] ?? [])]
        .filter(r => {
          const key = `${r.date}|${r.score}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .sort((x, y) => y.date.localeCompare(x.date))
        .slice(0, 20);
    }
    history[pid] = merged;
  }

  const personalRecords: TrainingState['personalRecords'] = {};
  const prPlayers = new Set([...Object.keys(a.personalRecords ?? {}), ...Object.keys(b.personalRecords ?? {})]);
  for (const pid of prPlayers) {
    const pa = a.personalRecords?.[pid] ?? {};
    const pb = b.personalRecords?.[pid] ?? {};
    const out: Record<string, number> = {};
    for (const d of new Set([...Object.keys(pa), ...Object.keys(pb)])) {
      const va = pa[d];
      const vb = pb[d];
      if (va === undefined) { out[d] = vb; continue; }
      if (vb === undefined) { out[d] = va; continue; }
      const higher = DRILL_DEFINITIONS.find(x => x.id === d)?.higherIsBetter ?? true;
      out[d] = higher ? Math.max(va, vb) : Math.min(va, vb);
    }
    personalRecords[pid] = out;
  }

  const badges = Array.from(new Set([...(a.badges ?? []), ...(b.badges ?? [])]));
  return { history, personalRecords, badges };
}

export interface SaveResultReturn {
  isNewPR: boolean;
  /** Was er al een eerder resultaat? (false = eerste keer deze oefening) */
  hadPrevious: boolean;
  oldPR: number | undefined;
  newPR: number;
}

interface TrainingStore extends TrainingState {
  selectedPlayerId: string | null;
  setSelectedPlayerId: (id: string | null) => void;
  clearGuestData: () => void;
  saveResult: (
    drillId: DrillId,
    score: number,
    higherIsBetter: boolean,
    playerId: string,
    metadata?: Record<string, number>,
  ) => SaveResultReturn;
  addBadge: (badge: string) => void;
}

export const useTrainingStore = create<TrainingStore>((set, get) => ({
  ...load(),
  selectedPlayerId: null,

  setSelectedPlayerId: (id) => set({ selectedPlayerId: id }),

  clearGuestData: () => {
    const state = get();
    const history = { ...state.history };
    const personalRecords = { ...state.personalRecords };
    delete history[GUEST_PLAYER_ID];
    delete personalRecords[GUEST_PLAYER_ID];
    const next = { history, personalRecords, badges: state.badges };
    persist(next);
    set(next);
  },

  saveResult: (drillId, score, higherIsBetter, playerId, metadata) => {
    const state = get();

    const playerHistory = state.history[playerId] ?? {};
    const prev = playerHistory[drillId] ?? [];
    const newResult: DrillResult = { date: new Date().toISOString(), score, metadata };
    const updated = [newResult, ...prev].slice(0, 20);

    const playerPRs = state.personalRecords[playerId] ?? {};
    const currentPR: number | undefined = playerPRs[drillId];
    const hadPrevious = currentPR !== undefined;
    const newPR = currentPR === undefined
      ? score
      : higherIsBetter ? Math.max(currentPR, score) : Math.min(currentPR, score);
    const isNewPR = newPR !== currentPR;

    const next: TrainingState = {
      history: {
        ...state.history,
        [playerId]: { ...playerHistory, [drillId]: updated },
      },
      personalRecords: {
        ...state.personalRecords,
        [playerId]: { ...playerPRs, [drillId]: newPR },
      },
      badges: state.badges,
    };
    persist(next);
    set(next);

    return { isNewPR, hadPrevious, oldPR: currentPR, newPR };
  },

  addBadge: (badge) => {
    const state = get();
    if (state.badges.includes(badge)) return;
    const next = { ...state, badges: [...state.badges, badge] };
    persist(next);
    set(next);
  },
}));

// Bij het opstarten: stand uit de database ophalen en samenvoegen met wat
// dit apparaat lokaal nog had. Daarna gaat elke wijziging ook naar de database.
async function syncWithServer() {
  try {
    const res = await fetch(`${API_BASE}/api/training`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const server = (await res.json()) as TrainingState | null;
    const local = useTrainingStore.getState();
    const localData: TrainingState = {
      history: local.history, personalRecords: local.personalRecords, badges: local.badges,
    };
    const merged = withoutGuest(server ? mergeStates(server, withoutGuest(localData)) : withoutGuest(localData));
    // Gastresultaten van deze sessie blijven in het geheugen, niet in de database
    const next: TrainingState = {
      history: { ...merged.history, ...(local.history[GUEST_PLAYER_ID] ? { [GUEST_PLAYER_ID]: local.history[GUEST_PLAYER_ID] } : {}) },
      personalRecords: { ...merged.personalRecords, ...(local.personalRecords[GUEST_PLAYER_ID] ? { [GUEST_PLAYER_ID]: local.personalRecords[GUEST_PLAYER_ID] } : {}) },
      badges: merged.badges,
    };
    useTrainingStore.setState(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    serverSynced = true;
    pushToServer(merged);
  } catch {
    // Server niet bereikbaar: lokaal verder, bij de volgende start opnieuw proberen
  }
}

if (typeof window !== 'undefined') void syncWithServer();
