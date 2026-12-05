import { create } from 'zustand';
import { PlayerProfile, ActiveGameState, InputMode } from '../data/types';
import {
  fetchProfiles, upsertProfile, fetchPausedGames,
  upsertPausedGame, removePausedGame,
} from '../lib/supabase';
import { initPlayerProfile } from '../engine/statsEngine';


export const ACCENT_COLORS = [
  { label: 'Groen',  value: '#00C853', dim: '#00963D' },
  { label: 'Rood',   value: '#FF3B30', dim: '#CC2020' },
  { label: 'Blauw',  value: '#007AFF', dim: '#005EC4' },
  { label: 'Goud',   value: '#FFD700', dim: '#C8A800' },
  { label: 'Paars',  value: '#AF52DE', dim: '#8B3DB8' },
  { label: 'Oranje', value: '#FF9500', dim: '#CC7600' },
];

function applyAccentColor(value: string, dim: string) {
  document.documentElement.style.setProperty('--color-accent', value);
  document.documentElement.style.setProperty('--color-accent-dim', dim);
  // Update theme-color meta tag
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', value);
}

interface AppStore {
  players: PlayerProfile[];
  pausedGames: ActiveGameState[];
  inputMode: InputMode;
  accentColor: string;
  isLoading: boolean;

  loadAll: () => Promise<void>;
  addPlayer: (name: string) => Promise<PlayerProfile>;
  updatePlayer: (player: PlayerProfile) => Promise<void>;
  setInputMode: (mode: InputMode) => void;
  setAccentColor: (value: string) => void;
  loadPausedGames: () => Promise<void>;
  savePaused: (state: ActiveGameState) => Promise<void>;
  removePaused: (gameId: string) => Promise<void>;
  getPlayerById: (id: string) => PlayerProfile | undefined;
}

// Laad opgeslagen accentkleur bij opstarten
const storedAccent = localStorage.getItem('accentColor');
const storedDim    = localStorage.getItem('accentColorDim');
if (storedAccent && storedDim) applyAccentColor(storedAccent, storedDim);

export const useAppStore = create<AppStore>((set, get) => ({
  players: [],
  pausedGames: [],
  inputMode: (localStorage.getItem('inputMode') as InputMode) ?? 'total',
  accentColor: storedAccent ?? '#00C853',
  isLoading: false,

  loadAll: async () => {
    set({ isLoading: true });
    const [profiles, pausedGames] = await Promise.all([
      fetchProfiles().catch(() => [] as PlayerProfile[]),
      fetchPausedGames().catch(() => [] as ActiveGameState[]),
    ]);
    set({ players: profiles, pausedGames, isLoading: false });
  },

  addPlayer: async (name: string) => {
    const player = initPlayerProfile(name.trim());
    await upsertProfile(player);
    set(s => ({ players: [...s.players, player] }));
    return player;
  },

  updatePlayer: async (player: PlayerProfile) => {
    await upsertProfile(player);
    set(s => ({
      players: s.players.map(p => p.id === player.id ? player : p),
    }));
  },

  setInputMode: (mode: InputMode) => {
    localStorage.setItem('inputMode', mode);
    set({ inputMode: mode });
  },

  setAccentColor: (value: string) => {
    const color = ACCENT_COLORS.find(c => c.value === value) ?? ACCENT_COLORS[0];
    localStorage.setItem('accentColor', color.value);
    localStorage.setItem('accentColorDim', color.dim);
    applyAccentColor(color.value, color.dim);
    set({ accentColor: color.value });
  },

  loadPausedGames: async () => {
    const pausedGames = await fetchPausedGames().catch(() => [] as ActiveGameState[]);
    set({ pausedGames });
  },

  savePaused: async (state: ActiveGameState) => {
    await upsertPausedGame(state);
    set(s => ({
      pausedGames: [
        ...s.pausedGames.filter(g => g.gameId !== state.gameId),
        state,
      ],
    }));
  },

  removePaused: async (gameId: string) => {
    await removePausedGame(gameId);
    set(s => ({
      pausedGames: s.pausedGames.filter(g => g.gameId !== gameId),
    }));
  },

  getPlayerById: (id: string) => get().players.find(p => p.id === id),
}));
