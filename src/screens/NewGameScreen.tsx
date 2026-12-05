import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '../store/appStore';
import { useGameStore } from '../store/gameStore';
import { PlayerAvatar } from '../components/ui/PlayerAvatar';
import { Button } from '../components/ui/Button';
import { ArrowLeft, Plus, Check, Users, X, User } from 'lucide-react';
import { GameType, GameFormat, GUEST_PLAYER_ID, resolvePlayer } from '../data/types';

const GAME_TYPES: { type: GameType; label: string; sub: string }[] = [
  { type: 'x01_501', label: '501', sub: 'Klassiek dartspel' },
  { type: 'x01_301', label: '301', sub: 'Kortere variant' },
  { type: 'x01_101', label: '101', sub: 'Snelle variant' },
  { type: 'x01_handicap', label: 'Handicap', sub: 'Per speler eigen vertrekpunt' },
  { type: 'cricket', label: 'Cricket', sub: 'Countdown-modus' },
];

const FORMATS: { id: string; format: GameFormat; sets: number; label: string; sub: string }[] = [
  { id: 'single', format: 'single', sets: 1, label: 'Enkelvoudig', sub: '1 leg' },
  { id: 'bestOf3', format: 'bestOf3', sets: 1, label: 'Best of 3', sub: 'Eerst 2 legs' },
  { id: 'bestOf5', format: 'bestOf5', sets: 1, label: 'Best of 5', sub: 'Eerst 3 legs' },
  { id: 'comp1', format: 'competition', sets: 1, label: 'Competitie, 1 set', sub: 'Eerst 4 legs' },
  { id: 'comp3', format: 'competition', sets: 2, label: 'Competitie, best of 3 sets', sub: 'Eerst 2 sets van 4 legs' },
];

const HANDICAP_SCORES = [101, 170, 201, 301, 401, 501];

type Step = 'type' | 'format' | 'players' | 'handicap' | 'teams';

export function NewGameScreen() {
  const navigate = useNavigate();
  const { players, addPlayer } = useAppStore();
  const startGame = useGameStore(s => s.startGame);

  const [step, setStep] = useState<Step>('type');
  const [gameType, setGameType] = useState<GameType>('x01_501');
  const [format, setFormat] = useState<GameFormat>('single');
  const [setsToWin, setSetsToWin] = useState(1);
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<string[]>([]);
  const [teams, setTeams] = useState<string[][] | null>(null);
  const [teamsEnabled, setTeamsEnabled] = useState(false);
  const [newName, setNewName] = useState('');
  const [showAddPlayer, setShowAddPlayer] = useState(false);
  const [playerStartingScores, setPlayerStartingScores] = useState<Record<string, number>>({});

  const isHandicap = gameType === 'x01_handicap';

  const togglePlayer = (id: string) => {
    setSelectedPlayerIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleAddPlayer = async () => {
    if (!newName.trim()) return;
    const p = await addPlayer(newName.trim());
    setSelectedPlayerIds(prev => [...prev, p.id]);
    setNewName('');
    setShowAddPlayer(false);
  };

  const goToHandicap = () => {
    // Initialiseer alle geselecteerde spelers op 501 als nog niet ingesteld
    const init: Record<string, number> = {};
    for (const id of selectedPlayerIds) {
      init[id] = playerStartingScores[id] ?? 501;
    }
    setPlayerStartingScores(init);
    setStep('handicap');
  };

  const handleStart = () => {
    if (selectedPlayerIds.length < 1) return;
    startGame({
      gameType,
      format,
      playerIds: selectedPlayerIds,
      teams: teamsEnabled ? teams : null,
      legsToWinSet: 4,
      setsToWin: format === 'competition' ? setsToWin : 1,
      playerStartingScores: isHandicap ? playerStartingScores : undefined,
    });
    navigate('/spel');
  };

  const handleBack = () => {
    if (step === 'type') navigate('/');
    else if (step === 'format') setStep('type');
    else if (step === 'players') setStep('format');
    else if (step === 'handicap') setStep('players');
    else if (step === 'teams') setStep('players');
  };

  // Stap-indicator: toon 4 stappen bij handicap, anders 3
  const mainSteps: Step[] = isHandicap
    ? ['type', 'format', 'players', 'handicap']
    : ['type', 'format', 'players'];
  const stepIndex = mainSteps.indexOf(step);

  return (
    <div className="h-screen bg-background flex flex-col pt-safe-top pb-safe-bottom">
      {/* Header */}
      <div className="flex items-center gap-3 px-6 pt-8 pb-4">
        <button onPointerDown={handleBack} className="p-2 touch-manipulation">
          <ArrowLeft size={24} className="text-text-primary" />
        </button>
        <h1 className="text-2xl font-semibold text-text-primary flex-1">Nieuw spel</h1>
      </div>

      {/* Step indicator */}
      <div className="flex gap-2 px-6 mb-4">
        {mainSteps.map((s, i) => (
          <div
            key={s}
            className={`flex-1 h-1 rounded-full transition-colors ${i <= stepIndex ? 'bg-accent' : 'bg-surface2'}`}
          />
        ))}
      </div>

      <div className="flex-1 px-6 overflow-y-auto">
        <AnimatePresence mode="wait">

          {/* Stap 1: Speltype */}
          {step === 'type' && (
            <motion.div
              key="type"
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              className="space-y-3"
            >
              <h2 className="text-xl font-semibold text-text-primary mb-4">Speltype</h2>
              {GAME_TYPES.map(({ type, label, sub }) => (
                <button
                  key={type}
                  onPointerDown={() => { setGameType(type); setStep('format'); }}
                  className={`w-full bg-surface rounded-2xl p-5 flex items-center justify-between touch-manipulation ${gameType === type ? 'border-2 border-accent' : 'border-2 border-transparent'}`}
                >
                  <div className="text-left">
                    <div className="text-text-primary font-semibold text-xl">{label}</div>
                    <div className="text-text-secondary text-sm">{sub}</div>
                  </div>
                  {gameType === type && <Check size={20} className="text-accent" />}
                </button>
              ))}
            </motion.div>
          )}

          {/* Stap 2: Formaat */}
          {step === 'format' && (
            <motion.div
              key="format"
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              className="space-y-3"
            >
              <h2 className="text-xl font-semibold text-text-primary mb-4">Formaat</h2>
              {FORMATS.map(({ id, format: f, sets, label, sub }) => {
                const isChosen = format === f && (f !== 'competition' || setsToWin === sets);
                return (
                <button
                  key={id}
                  onPointerDown={() => { setFormat(f); setSetsToWin(sets); setStep('players'); }}
                  className={`w-full bg-surface rounded-2xl p-5 flex items-center justify-between touch-manipulation ${isChosen ? 'border-2 border-accent' : 'border-2 border-transparent'}`}
                >
                  <div className="text-left">
                    <div className="text-text-primary font-semibold text-xl">{label}</div>
                    <div className="text-text-secondary text-sm">{sub}</div>
                  </div>
                  {isChosen && <Check size={20} className="text-accent" />}
                </button>
                );
              })}
            </motion.div>
          )}

          {/* Stap 3: Spelers */}
          {step === 'players' && (
            <motion.div
              key="players"
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-text-primary">Spelers kiezen</h2>
                <button
                  onPointerDown={() => setShowAddPlayer(true)}
                  className="flex items-center gap-1 text-accent text-sm font-semibold touch-manipulation"
                >
                  <Plus size={18} /> Nieuw
                </button>
              </div>

              {showAddPlayer && (
                <div className="bg-surface2 rounded-2xl p-4 mb-4 flex gap-2">
                  <input
                    type="text"
                    placeholder="Naam nieuw profiel"
                    value={newName}
                    onChange={e => setNewName(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleAddPlayer()}
                    autoFocus
                    className="flex-1 bg-transparent text-text-primary outline-none text-base"
                  />
                  <button onPointerDown={handleAddPlayer} className="text-accent font-semibold touch-manipulation">
                    Toevoegen
                  </button>
                  <button onPointerDown={() => setShowAddPlayer(false)}>
                    <X size={18} className="text-text-secondary" />
                  </button>
                </div>
              )}

              <div className="space-y-2 mb-4">
                {players.map(p => {
                  const selected = selectedPlayerIds.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      onPointerDown={() => togglePlayer(p.id)}
                      className={`w-full bg-surface rounded-2xl p-4 flex items-center gap-4 touch-manipulation ${selected ? 'border-2 border-accent' : 'border-2 border-transparent'}`}
                    >
                      <PlayerAvatar name={p.name} avatarUrl={p.avatarUrl} size="md" />
                      <span className="flex-1 text-left text-text-primary font-semibold">{p.nickname || p.name}</span>
                      {selected && <Check size={20} className="text-accent" />}
                    </button>
                  );
                })}

                {players.length > 0 && (
                  <div className="flex items-center gap-3 py-1">
                    <div className="flex-1 h-px bg-surface2" />
                    <span className="text-text-secondary text-xs">of</span>
                    <div className="flex-1 h-px bg-surface2" />
                  </div>
                )}

                <button
                  onPointerDown={() => togglePlayer(GUEST_PLAYER_ID)}
                  className={`w-full rounded-2xl p-4 flex items-center gap-4 touch-manipulation border-2 border-dashed transition-colors ${
                    selectedPlayerIds.includes(GUEST_PLAYER_ID) ? 'border-accent bg-accent/10' : 'border-surface2 bg-surface'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-surface2 flex items-center justify-center shrink-0">
                    <User size={18} className="text-text-secondary" />
                  </div>
                  <div className="flex-1 text-left">
                    <p className="text-text-primary font-semibold">Gast</p>
                    <p className="text-text-secondary text-xs">Stats worden niet opgeslagen</p>
                  </div>
                  {selectedPlayerIds.includes(GUEST_PLAYER_ID) && <Check size={20} className="text-accent" />}
                </button>
              </div>

              {selectedPlayerIds.length >= 4 && (
                <button
                  onPointerDown={() => setTeamsEnabled(!teamsEnabled)}
                  className={`w-full bg-surface rounded-2xl p-4 flex items-center gap-3 mb-4 touch-manipulation ${teamsEnabled ? 'border-2 border-accent' : 'border-2 border-transparent'}`}
                >
                  <Users size={20} className={teamsEnabled ? 'text-accent' : 'text-text-secondary'} />
                  <span className="text-text-primary font-semibold">Teams spelen</span>
                  {teamsEnabled && <Check size={20} className="text-accent ml-auto" />}
                </button>
              )}

              <Button
                variant="primary"
                size="xl"
                fullWidth
                onPointerDown={isHandicap ? goToHandicap : handleStart}
                disabled={selectedPlayerIds.length < (isHandicap ? 2 : 1)}
              >
                {isHandicap
                  ? `Vertrekpunt instellen →`
                  : `Start spel (${selectedPlayerIds.length} ${selectedPlayerIds.length === 1 ? 'speler' : 'spelers'})`
                }
              </Button>
            </motion.div>
          )}

          {/* Stap 4 (handicap): Vertrekpunt per speler */}
          {step === 'handicap' && (
            <motion.div
              key="handicap"
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
            >
              <h2 className="text-xl font-semibold text-text-primary mb-1">Vertrekpunt</h2>
              <p className="text-text-secondary text-sm mb-5">Kies voor elke speler de beginstand.</p>

              <div className="space-y-4 mb-6">
                {selectedPlayerIds.map(id => {
                  const profile = resolvePlayer(id, players);
                  const name = profile?.nickname || profile?.name || 'Gast';
                  const current = playerStartingScores[id] ?? 501;
                  return (
                    <div key={id} className="bg-surface rounded-2xl p-4">
                      <div className="flex items-center gap-3 mb-3">
                        <PlayerAvatar name={name} avatarUrl={profile?.avatarUrl} size="sm" />
                        <div>
                          <p className="text-text-primary font-semibold">{name}</p>
                          <p className="text-accent font-semibold text-lg">{current}</p>
                        </div>
                      </div>
                      <div className="flex gap-2 flex-wrap">
                        {HANDICAP_SCORES.map(score => (
                          <button
                            key={score}
                            onPointerDown={() => setPlayerStartingScores(prev => ({ ...prev, [id]: score }))}
                            className={`px-3 py-1.5 rounded-xl text-sm font-semibold touch-manipulation transition-colors ${
                              current === score
                                ? 'bg-accent text-black'
                                : 'bg-surface2 text-text-secondary'
                            }`}
                          >
                            {score}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              <Button
                variant="primary"
                size="xl"
                fullWidth
                onPointerDown={handleStart}
              >
                Start spel ({selectedPlayerIds.length} spelers)
              </Button>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  );
}
