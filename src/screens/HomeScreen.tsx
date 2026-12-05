import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAppStore, ACCENT_COLORS } from '../store/appStore';
import { useGameStore } from '../store/gameStore';
import { PlayerAvatar } from '../components/ui/PlayerAvatar';
import { Button } from '../components/ui/Button';
import { Play, Users, History, Target, Clock, LogOut, Swords, Trash2, Dumbbell } from 'lucide-react';
import { signOut } from '../lib/supabase';
import { getRecentAverageFromStats, getWinPercentage } from '../engine/statsEngine';

export function HomeScreen() {
  const navigate = useNavigate();
  const { players, pausedGames, loadAll, removePaused, accentColor, setAccentColor } = useAppStore();
  const resumeGame = useGameStore(s => s.resumeGame);

  useEffect(() => { loadAll(); }, [loadAll]);

  const handleResume = (gameId: string) => {
    const paused = pausedGames.find(g => g.gameId === gameId);
    if (paused) { resumeGame(paused); navigate('/spel'); }
  };

  return (
    <div className="h-screen bg-background flex flex-col overflow-hidden">
      {/* Header — inclusief safe-area top */}
      <div className="flex items-center justify-between px-6 pt-safe-top pb-4 shrink-0" style={{ paddingTop: 'max(env(safe-area-inset-top), 2rem)' }}>
        <div className="flex items-center gap-3">
          <Target size={32} className="text-accent" />
          <h1 className="score-display text-4xl text-text-primary tracking-tight">DartMate</h1>
        </div>
        <button onPointerDown={() => signOut()} className="p-2 touch-manipulation">
          <LogOut size={20} className="text-text-secondary" />
        </button>
      </div>

      <motion.div className="flex-1 px-6 py-2 overflow-y-auto space-y-8" style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 2rem)' }}
        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}>

        {/* Nieuw spel */}
        <div>
          <Button variant="primary" size="xl" fullWidth onPointerDown={() => navigate('/nieuw-spel')}
            className="h-20 text-2xl font-semibold">
            <Play size={24} className="mr-3" fill="currentColor" />
            Nieuw spel
          </Button>
        </div>

        {/* Navigatie */}
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" size="lg" fullWidth onPointerDown={() => navigate('/spelers')} className="!px-4 !text-base">
            <Users size={20} className="mr-2 shrink-0" /> Spelers
          </Button>
          <Button variant="secondary" size="lg" fullWidth onPointerDown={() => navigate('/geschiedenis')} className="!px-4 !text-base">
            <History size={20} className="mr-2 shrink-0" /> Geschiedenis
          </Button>
          <Button variant="secondary" size="lg" fullWidth onPointerDown={() => navigate('/competitie')} className="col-span-2">
            <Swords size={20} className="mr-2 shrink-0" /> Onderlinge stand
          </Button>
          <Button variant="secondary" size="lg" fullWidth onPointerDown={() => navigate('/training')} className="col-span-2">
            <Dumbbell size={20} className="mr-2 shrink-0" /> Training
          </Button>
        </div>

        {/* Lopende potjes */}
        {pausedGames.length > 0 && (
          <div>
            <h2 className="text-text-secondary text-sm font-medium mb-3">Lopende potjes</h2>
            <div className="space-y-2">
              {pausedGames.map(g => {
                const label = g.gameType === 'cricket' ? 'Cricket' : g.gameType === 'x01_501' ? '501' : g.gameType === 'x01_301' ? '301' : g.gameType === 'x01_handicap' ? 'Handicap' : '101';
                const time = g.pausedAt ? new Date(g.pausedAt).toLocaleString('nl-NL', { hour: '2-digit', minute: '2-digit' }) : '';
                return (
                  <div key={g.gameId} className="flex items-center gap-2">
                    <button onPointerDown={() => handleResume(g.gameId)}
                      className="flex-1 bg-surface rounded-2xl p-4 flex items-center gap-4 active:bg-surface2 touch-manipulation">
                      <Clock size={20} className="text-warning shrink-0" />
                      <div className="flex-1 text-left">
                        <div className="text-text-primary font-semibold">{label}</div>
                        <div className="text-text-secondary text-sm">{g.playerIds.length} spelers · {time}</div>
                      </div>
                      <div className="text-accent text-sm font-semibold">Hervat</div>
                    </button>
                    <button onPointerDown={() => removePaused(g.gameId)}
                      className="bg-surface rounded-2xl p-4 text-danger active:bg-surface2 touch-manipulation shrink-0">
                      <Trash2 size={20} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Speler stats-dashboard */}
        {players.length > 0 && (
          <div>
            <h2 className="text-text-secondary text-sm font-medium mb-3">Spelers</h2>
            <div className="space-y-2">
              {players.slice(0, 6).map(p => {
                const avg = getRecentAverageFromStats(p.stats);
                const winPct = getWinPercentage(p.stats);
                const streak = p.stats.currentWinStreak;
                return (
                  <button key={p.id} onPointerDown={() => navigate(`/speler/${p.id}`)}
                    className="w-full bg-surface rounded-2xl p-4 flex items-center gap-4 active:bg-surface2 touch-manipulation">
                    <PlayerAvatar name={p.name} avatarUrl={p.avatarUrl} size="md" />
                    <div className="flex-1 text-left min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="text-text-primary font-semibold truncate">{p.name}</span>
                        {p.nickname && <span className="text-accent text-xs">"{p.nickname}"</span>}
                      </div>
                      <div className="text-text-secondary text-xs mt-0.5">
                        {p.stats.gamesPlayed} {p.stats.gamesPlayed === 1 ? 'potje' : 'potjes'} · {winPct}% gewonnen
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="score-display text-2xl text-accent">{avg > 0 ? avg.toFixed(1) : '—'}</div>
                      {streak >= 2 && (
                        <div className="text-warning text-xs font-semibold">{streak} op rij gewonnen</div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Themakleur */}
        <div>
          <h2 className="text-text-secondary text-sm font-medium mb-3">Themakleur</h2>
          <div className="bg-surface rounded-2xl p-4">
            <div className="flex gap-3 flex-wrap">
              {ACCENT_COLORS.map(c => (
                <button
                  key={c.value}
                  onPointerDown={() => setAccentColor(c.value)}
                  className="flex flex-col items-center gap-1.5 touch-manipulation"
                >
                  <div
                    className={`w-10 h-10 rounded-full transition-shadow ${accentColor === c.value ? 'ring-2 ring-text-primary ring-offset-2 ring-offset-surface' : ''}`}
                    style={{ backgroundColor: c.value }}
                  />
                  <span className="text-text-secondary text-xs">{c.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

      </motion.div>
    </div>
  );
}
