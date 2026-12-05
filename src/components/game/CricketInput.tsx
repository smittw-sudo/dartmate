import React, { useState } from 'react';
import { useGameStore } from '../../store/gameStore';
import { useAppStore } from '../../store/appStore';
import {
  getCricketProgress, getOpenTargets, CRICKET_TARGETS, REQUIRED_HITS, CricketTarget,
} from '../../engine/cricketLogic';
import { Button } from '../ui/Button';
import { CheckCircle2 } from 'lucide-react';

/** Dots showing 0–3 hits (existing = faded, new = bright) */
function HitDots({ existing, added }: { existing: number; added: number }) {
  return (
    <div className="flex gap-1.5">
      {[0, 1, 2].map(i => {
        const isFilled = i < existing;
        const isNew = !isFilled && i < existing + added;
        return (
          <div
            key={i}
            className={`w-3 h-3 rounded-full transition-colors ${
              isFilled ? 'bg-accent opacity-50' : isNew ? 'bg-accent' : 'bg-surface2'
            }`}
          />
        );
      })}
    </div>
  );
}

// id = keuze per doel; hits = aantal raakschoten; darts = aantal pijlen dat het kost
const HIT_OPTIONS: { id: string; label: string; hits: number; darts: number }[] = [
  { id: '0',  label: '—',  hits: 0, darts: 0 },
  { id: 'S',  label: 'S',  hits: 1, darts: 1 },
  { id: 'SS', label: '2S', hits: 2, darts: 2 },
  { id: 'D',  label: 'D',  hits: 2, darts: 1 },
  { id: 'T',  label: 'T',  hits: 3, darts: 1 },
];
const optionById = (id: string | undefined) => HIT_OPTIONS.find(o => o.id === id) ?? HIT_OPTIONS[0];

export function CricketInput() {
  const game = useGameStore(s => s.game);
  const submitCricketVisit = useGameStore(s => s.submitCricketVisit);
  const players = useAppStore(s => s.players);

  const [choice, setChoice] = useState<Record<string | number, string>>({});

  if (!game) return null;

  const currentPlayerId = game.playerIds[game.currentPlayerIndex];
  const progress = getCricketProgress(game, currentPlayerId);
  const openTargets = getOpenTargets(game, currentPlayerId, 3);

  const getKey = (t: CricketTarget) => (t === 'bull' ? 'bull' : t);

  // S/D/T kost één pijl, 2S kost er twee; maximaal 3 pijlen per beurt
  const hits: Record<string | number, number> = Object.fromEntries(
    Object.entries(choice).map(([k, id]) => [k, optionById(id).hits]),
  );
  const totalDarts = Object.values(choice).reduce((sum, id) => sum + optionById(id).darts, 0);

  const selectOption = (t: CricketTarget, id: string) => {
    const key = getKey(t);
    setChoice(prev => ({ ...prev, [key]: id }));
  };

  const handleConfirm = () => {
    const entries = openTargets.map(t => ({ target: t, hits: hits[getKey(t)] ?? 0 }));
    submitCricketVisit(entries, totalDarts > 0 ? totalDarts : undefined);
    setChoice({});
  };

  const handleMiss = () => {
    submitCricketVisit([]);
    setChoice({});
  };

  return (
    <div className="flex flex-col gap-3 w-full">
      {/* Progress overview table */}
      <div className="w-full overflow-x-auto">
        <table className="w-full text-center text-sm">
          <thead>
            <tr className="text-text-secondary">
              <th className="px-2 py-1 text-left text-xs">Doel</th>
              {game.playerIds.map(pid => {
                const p = players.find(x => x.id === pid);
                return (
                  <th
                    key={pid}
                    className={`px-2 py-1 text-xs ${pid === currentPlayerId ? 'text-accent' : ''}`}
                  >
                    {p?.name ?? '?'}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {CRICKET_TARGETS.map(t => {
              const key = getKey(t);
              const tLabel = t === 'bull' ? 'Bull' : String(t);
              const isCurrentTarget = openTargets[0] === t;
              return (
                <tr key={tLabel} className={isCurrentTarget ? 'bg-accent/10' : ''}>
                  <td className={`px-2 py-1 text-left font-semibold text-sm ${isCurrentTarget ? 'text-accent' : 'text-text-secondary'}`}>
                    {tLabel}
                  </td>
                  {game.playerIds.map(pid => {
                    const p = getCricketProgress(game, pid);
                    const h = p[key] ?? 0;
                    const addedNow = pid === currentPlayerId ? (hits[key] ?? 0) : 0;
                    return (
                      <td key={pid} className="px-2 py-1">
                        {h >= REQUIRED_HITS ? (
                          <CheckCircle2 size={16} className="text-accent mx-auto" />
                        ) : (
                          <HitDots existing={h} added={addedNow} />
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Per-target S/D/T input */}
      <div className="bg-surface rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-text-secondary text-sm font-semibold">Raakschoten invoeren</span>
          <span className={`text-lg font-semibold tabular ${totalDarts === 3 ? 'text-accent' : 'text-text-primary'}`}>
            {totalDarts}/3 pijlen
          </span>
        </div>

        {openTargets.length === 0 ? (
          <p className="text-center text-accent font-semibold py-2">Alle doelen afgevinkt</p>
        ) : (
          <div className="space-y-2">
            {openTargets.map((t, idx) => {
              const key = getKey(t);
              const existing = progress[key] ?? 0;
              const needed = REQUIRED_HITS - existing;
              const selected = hits[key] ?? 0;
              const selectedId = choice[key] ?? '0';
              const dartsHere = optionById(selectedId).darts;
              const label = t === 'bull' ? 'Bull' : String(t);
              const isFirst = idx === 0;

              return (
                <div
                  key={key}
                  className={`flex items-center gap-2 py-2 px-3 rounded-xl ${isFirst ? 'bg-accent/10 border border-accent/30' : 'bg-surface2'}`}
                >
                  {/* Target label */}
                  <span className={`font-semibold text-xl w-12 tabular shrink-0 ${isFirst ? 'text-accent' : 'text-text-primary'}`}>
                    {label}
                  </span>

                  {/* Dots */}
                  <div className="shrink-0">
                    <HitDots existing={existing} added={selected} />
                  </div>

                  {/* S / D / T buttons */}
                  <div className="flex gap-1.5 ml-auto">
                    {HIT_OPTIONS.map(opt => {
                      const isSelected = selectedId === opt.id;
                      // Uitschakelen als de pijlen op zouden raken of als er meer
                      // raakschoten zijn dan dit doel nog nodig heeft
                      const dartsIfSelected = totalDarts - dartsHere + opt.darts;
                      const wouldExceedDarts = opt.hits > 0 && dartsIfSelected > 3;
                      const exceedsNeed = opt.hits > 0 && opt.hits > needed;
                      const disabled = !isSelected && (wouldExceedDarts || exceedsNeed);

                      return (
                        <button
                          key={opt.id}
                          onPointerDown={() => !disabled && selectOption(t, opt.id)}
                          disabled={disabled}
                          className={`w-10 h-10 rounded-xl text-sm font-semibold touch-manipulation transition-colors ${
                            isSelected
                              ? 'bg-accent text-black'
                              : disabled
                              ? 'bg-surface2 text-text-secondary opacity-30'
                              : 'bg-surface2 text-text-primary active:bg-surface'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex gap-2">
        <Button variant="secondary" size="lg" fullWidth onPointerDown={handleMiss}>
          Mis (0 raak)
        </Button>
        <Button
          variant="primary"
          size="lg"
          fullWidth
          onPointerDown={handleConfirm}
        >
          Bevestig {totalDarts > 0 ? `(${totalDarts} pijl${totalDarts !== 1 ? 'en' : ''})` : ''}
        </Button>
      </div>
    </div>
  );
}
