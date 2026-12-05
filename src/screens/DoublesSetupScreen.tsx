import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Check, Crosshair, User } from 'lucide-react';
import { useAppStore } from '../store/appStore';
import { useDoublesStore } from '../store/doublesStore';
import { PlayerAvatar } from '../components/ui/PlayerAvatar';
import { Button } from '../components/ui/Button';
import { GUEST_PLAYER_ID } from '../data/types';

const COUNT_OPTIONS = [20, 15, 10, 5];

export function DoublesSetupScreen() {
  const navigate = useNavigate();
  const players = useAppStore(s => s.players);
  const startSession = useDoublesStore(s => s.startSession);

  const [selectedPlayerIds, setSelectedPlayerIds] = useState<string[]>([]);
  const [count, setCount] = useState(10);
  const [order, setOrder] = useState<'random' | 'sequence'>('random');
  const [weakestFirst, setWeakestFirst] = useState(false);

  const togglePlayer = (id: string) =>
    setSelectedPlayerIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );

  const firstPlayer = players.find(p => p.id === selectedPlayerIds[0]);

  const handleStart = () => {
    if (selectedPlayerIds.length === 0) return;
    const playerNames: Record<string, string> = {};
    for (const pid of selectedPlayerIds) {
      if (pid === GUEST_PLAYER_ID) { playerNames[pid] = 'Gast'; continue; }
      const p = players.find(x => x.id === pid);
      if (p) playerNames[pid] = p.nickname || p.name;
    }
    const firstNonGuest = players.find(p => p.id === selectedPlayerIds[0]);
    startSession({
      playerIds: selectedPlayerIds,
      playerNames,
      count,
      order,
      weakestFirst: weakestFirst && !selectedPlayerIds.includes(GUEST_PLAYER_ID),
      preferredDoubles: firstNonGuest?.preferredDoubles ?? {},
    });
    navigate('/dubbels/spel');
  };

  return (
    <div className="h-screen bg-background flex flex-col pt-safe-top pb-safe-bottom">
      {/* Header */}
      <div className="flex items-center gap-3 px-6 pb-4 shrink-0" style={{ paddingTop: 'max(env(safe-area-inset-top), 2rem)' }}>
        <button onPointerDown={() => navigate('/training')} className="p-2 touch-manipulation">
          <ArrowLeft size={24} className="text-text-primary" />
        </button>
        <div className="flex items-center gap-2 flex-1">
          <Crosshair size={22} className="text-accent" />
          <h1 className="text-2xl font-semibold text-text-primary">Dubbels oefenen</h1>
        </div>
      </div>

      <div className="flex-1 px-6 pb-4 overflow-y-auto space-y-6">
        {/* Player selection */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05, duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}>
          <h2 className="text-text-secondary text-sm font-medium mb-3">Speler</h2>
          <div className="space-y-2">
            {players.map(p => {
              const isSelected = selectedPlayerIds.includes(p.id);
              return (
                <button
                  key={p.id}
                  onPointerDown={() => togglePlayer(p.id)}
                  className={`w-full bg-surface rounded-2xl p-4 flex items-center gap-3 touch-manipulation border-2 transition-colors ${
                    isSelected ? 'border-accent' : 'border-transparent'
                  }`}
                >
                  <PlayerAvatar name={p.name} avatarUrl={p.avatarUrl} size="md" />
                  <span className="text-text-primary font-semibold flex-1 text-left">{p.name}</span>
                  {isSelected && <Check size={18} className="text-accent shrink-0" />}
                </button>
              );
            })}
            {/* Scheidslijn */}
            {players.length > 0 && (
              <div className="flex items-center gap-3 py-1">
                <div className="flex-1 h-px bg-surface2" />
                <span className="text-text-secondary text-xs">of</span>
                <div className="flex-1 h-px bg-surface2" />
              </div>
            )}

            {/* Gast */}
            <button
              onPointerDown={() => togglePlayer(GUEST_PLAYER_ID)}
              className={`w-full rounded-2xl p-4 flex items-center gap-3 touch-manipulation border-2 border-dashed transition-colors ${
                selectedPlayerIds.includes(GUEST_PLAYER_ID) ? 'border-accent bg-accent/10' : 'border-surface2 bg-surface'
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-surface2 flex items-center justify-center shrink-0">
                <User size={18} className="text-text-secondary" />
              </div>
              <span className="text-text-primary font-semibold flex-1 text-left">Gast</span>
              {selectedPlayerIds.includes(GUEST_PLAYER_ID) && <Check size={18} className="text-accent shrink-0" />}
            </button>
          </div>
        </motion.div>

        {/* Count */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}>
          <h2 className="text-text-secondary text-sm font-medium mb-3">Aantal dubbels</h2>
          <div className="flex gap-2">
            {COUNT_OPTIONS.map(n => (
              <button
                key={n}
                onPointerDown={() => setCount(n)}
                className={`flex-1 h-12 rounded-xl text-lg font-semibold touch-manipulation transition-colors ${
                  count === n ? 'bg-accent text-black' : 'bg-surface2 text-text-primary'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Order */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
          className={weakestFirst ? 'opacity-40 pointer-events-none' : ''}
        >
          <h2 className="text-text-secondary text-sm font-medium mb-3">Volgorde</h2>
          <div className="grid grid-cols-2 gap-2">
            {(['random', 'sequence'] as const).map(o => (
              <button
                key={o}
                onPointerDown={() => setOrder(o)}
                className={`bg-surface rounded-2xl p-4 text-left touch-manipulation border-2 transition-colors ${
                  order === o ? 'border-accent' : 'border-transparent'
                }`}
              >
                <div className="text-text-primary font-semibold">{o === 'random' ? 'Willekeurig' : 'D20 → D1'}</div>
                <div className="text-text-secondary text-xs">{o === 'random' ? 'Gemengde volgorde' : 'Aflopend'}</div>
              </button>
            ))}
          </div>
        </motion.div>

        {/* Weakest first toggle */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}>
          <button
            onPointerDown={() => selectedPlayerIds.length > 0 && setWeakestFirst(v => !v)}
            disabled={selectedPlayerIds.length === 0}
            className={`w-full bg-surface rounded-2xl p-4 flex items-center justify-between touch-manipulation border-2 transition-colors ${
              weakestFirst ? 'border-accent' : 'border-transparent'
            } ${selectedPlayerIds.length === 0 ? 'opacity-40' : ''}`}
          >
            <div className="text-left">
              <div className="text-text-primary font-semibold">Zwakste eerst</div>
              <div className="text-text-secondary text-xs">Begin met minst geoefende dubbels</div>
            </div>
            <div className={`w-12 h-6 rounded-full transition-colors flex items-center px-1 ${weakestFirst ? 'bg-accent' : 'bg-surface2'}`}>
              <div className={`w-4 h-4 rounded-full bg-white transition-transform ${weakestFirst ? 'translate-x-6' : 'translate-x-0'}`} />
            </div>
          </button>
        </motion.div>
      </div>

      {/* Start button */}
      <div className="shrink-0 px-6 pb-8 pt-3 border-t border-surface2">
        <Button
          variant="primary"
          size="xl"
          fullWidth
          onPointerDown={handleStart}
          disabled={selectedPlayerIds.length === 0}
        >
          Start Oefenen
        </Button>
      </div>
    </div>
  );
}
