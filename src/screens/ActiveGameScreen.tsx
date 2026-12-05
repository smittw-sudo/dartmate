import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../store/gameStore';
import { useAppStore } from '../store/appStore';
import { useGame } from '../hooks/useGame';
import { TotalScoreInput } from '../components/game/TotalScoreInput';
import { DartboardInput } from '../components/game/DartboardInput';
import { CricketInput } from '../components/game/CricketInput';
import { CheckoutBar } from '../components/ui/CheckoutBar';
import { PlayerAvatar } from '../components/ui/PlayerAvatar';
import { OneEightyAnimation } from '../components/animations/OneEightyAnimation';
import { BrokenAnimation } from '../components/animations/BrokenAnimation';
import { LegWonAnimation } from '../components/animations/LegWonAnimation';
import { Button } from '../components/ui/Button';
import { Pause, RotateCcw, X } from 'lucide-react';
import { calculateAverage, getAverageFromStats } from '../engine/statsEngine';
import { resolvePlayer } from '../data/types';

// Drie dart-bolletjes die de pijlen in de huidige beurt visualiseren
function DartDots({ thrown }: { thrown: number[] }) {
  return (
    <div className="flex gap-1.5 mt-1">
      {[0, 1, 2].map(i => (
        <div
          key={i}
          className={`h-5 rounded-md flex items-center justify-center transition-colors duration-200 ${
            i < thrown.length
              ? 'bg-accent text-black text-xs font-semibold px-1.5 min-w-[20px]'
              : 'w-5 border border-surface2'
          }`}
        >
          {i < thrown.length ? thrown[i] : ''}
        </div>
      ))}
    </div>
  );
}

export function ActiveGameScreen() {
  const navigate = useNavigate();
  const game = useGameStore(s => s.game);
  const pauseGame = useGameStore(s => s.pauseGame);
  const abandonGame = useGameStore(s => s.abandonGame);
  const undoLastVisit = useGameStore(s => s.undoLastVisit);
  const showAnimation = useGameStore(s => s.showAnimation);
  const animationData = useGameStore(s => s.animationData);
  const clearAnimation = useGameStore(s => s.clearAnimation);
  const completedLegs = useGameStore(s => s.completedLegs);
  const pendingCricketFinish = useGameStore(s => s.pendingCricketFinish);
  const confirmCricketFinish = useGameStore(s => s.confirmCricketFinish);

  const players = useAppStore(s => s.players);
  const inputMode = useAppStore(s => s.inputMode);
  const setInputMode = useAppStore(s => s.setInputMode);

  const { checkoutSuggestion, currentPlayerId } = useGame();
  const [showAbandonConfirm, setShowAbandonConfirm] = useState(false);

  useEffect(() => {
    if (!game) navigate('/');
  }, [game, navigate]);

  useEffect(() => {
    if (game?.isGameOver) {
      setTimeout(() => navigate('/einde'), 1500);
    }
  }, [game?.isGameOver, navigate]);

  if (!game) return null;

  const isCricket = game.gameType === 'cricket';

  const handlePause = async () => {
    await pauseGame();
    navigate('/');
  };

  const handleAbandon = () => {
    abandonGame();
    navigate('/');
  };

  const getGameStats = (playerId: string) => {
    let scored = 0; let darts = 0;
    for (const leg of completedLegs) {
      for (const v of leg.visits) {
        if (v.playerId !== playerId) continue;
        if (!v.isBust) scored += v.totalScore;
        darts += v.dartsCount ?? v.darts.length;
      }
    }
    for (const v of game.visits.filter(v => v.playerId === playerId)) {
      if (!v.isBust) scored += v.totalScore;
      darts += v.dartsCount ?? v.darts.length;
    }
    const avg = darts === 0 ? 0 : calculateAverage(scored, darts);
    return { avg, darts };
  };

  const getLastVisitScore = (playerId: string) => {
    const visits = game.visits.filter(v => v.playerId === playerId && !v.isBust);
    if (visits.length === 0) return null;
    return visits[visits.length - 1].totalScore;
  };

  const gameTypeLabel =
    game.gameType === 'cricket'      ? 'Cricket' :
    game.gameType === 'x01_501'      ? '501' :
    game.gameType === 'x01_301'      ? '301' :
    game.gameType === 'x01_101'      ? '101' :
    game.gameType === 'x01_handicap' ? 'Handicap' : '—';

  const animationPlayer = resolvePlayer(animationData ?? '', players);
  const displayName = (pid: string) => {
    const p = resolvePlayer(pid, players);
    return p?.nickname || p?.name || '?';
  };

  // Dart scores voor de huidige beurt (dartboard-modus)
  const currentDartScores = game.currentVisitDarts.map(d => d.score);

  // ─── Player card ─────────────────────────────────────────────────────────────
  const PlayerCard = ({ pid, landscape }: { pid: string; landscape?: boolean }) => {
    const player = resolvePlayer(pid, players);
    const isCurrent = pid === currentPlayerId;
    const score = game.scores[pid];
    const { avg, darts: totalDarts } = getGameStats(pid);
    const lastScore = getLastVisitScore(pid);
    const legsWon = game.legsWon[pid] ?? 0;
    const setsWon = game.setsWon[pid] ?? 0;
    const careerAvg = !isCricket && player ? getAverageFromStats(player.stats) : 0;

    return (
      <motion.div
        key={pid}
        className={`bg-surface rounded-2xl p-3 flex flex-col gap-1 transition-colors duration-200 ${
          isCurrent ? 'border-2 border-accent' : 'border-2 border-transparent'
        } ${landscape ? 'w-full' : 'flex-1 min-w-[120px]'}`}
      >
        <div className="flex items-center gap-2">
          <PlayerAvatar name={player?.name ?? '?'} avatarUrl={player?.avatarUrl} size="sm" />
          <span className="text-text-primary font-semibold text-sm truncate flex-1">{displayName(pid)}</span>
          <div className="flex items-center gap-1.5 shrink-0">
            {legsWon > 0 && (
              <span className="text-accent text-xs font-semibold bg-accent/10 px-1.5 py-0.5 rounded-md">{legsWon}L</span>
            )}
            {setsWon > 0 && (
              <span className="text-text-secondary text-xs font-semibold">{setsWon}S</span>
            )}
          </div>
        </div>

        <div className={`score-display leading-none ${
          isCurrent ? 'text-accent' : 'text-text-primary'
        } ${landscape ? 'text-5xl' : 'text-4xl'}`}>
          {isCricket ? '—' : score}
        </div>

        {isCurrent && !isCricket && (
          <DartDots thrown={currentDartScores} />
        )}

        <div className="text-text-secondary text-xs mt-0.5">
          gem. {avg.toFixed(1)}
          {!isCricket && careerAvg > 0 && (
            <span className="opacity-40 ml-1">/ {careerAvg.toFixed(1)}</span>
          )}
          {totalDarts > 0 && (
            <span className="opacity-60 ml-2 whitespace-nowrap">{totalDarts} pijlen</span>
          )}
        </div>

        {isCurrent && (
          <div className="text-accent text-xs font-semibold mt-0.5">Aan de beurt</div>
        )}
        {lastScore !== null && !isCurrent && (
          <div className="text-text-secondary text-xs opacity-70">laatste: {lastScore}</div>
        )}
      </motion.div>
    );
  };

  // ─── Render ───────────────────────────────────────────────────────────────────
  return (
    <div className="h-screen bg-background overflow-hidden flex flex-col md:flex-row">

      {/* Cricket finish dart count modal */}
      {pendingCricketFinish && (
        <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-50 px-6">
          <div className="bg-surface rounded-2xl p-6 w-full max-w-sm space-y-4">
            <p className="text-text-primary font-semibold text-center text-lg">Hoeveel pijlen deze beurt?</p>
            <div className="grid grid-cols-3 gap-3">
              {[1, 2, 3].map(n => (
                <button key={n} onPointerDown={() => confirmCricketFinish(n)}
                  className="h-16 rounded-xl text-2xl font-semibold bg-surface2 text-text-primary active:bg-accent active:text-black touch-manipulation transition-transform">
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Animations */}
      <OneEightyAnimation visible={showAnimation === 'oneEighty'}
        playerName={animationPlayer ? (animationPlayer.nickname || animationPlayer.name) : ''} onDone={clearAnimation} />
      <BrokenAnimation visible={showAnimation === 'broken'}
        playerName={animationPlayer ? (animationPlayer.nickname || animationPlayer.name) : ''} onDone={clearAnimation} />
      <LegWonAnimation visible={showAnimation === 'legWon'}
        playerName={animationPlayer ? (animationPlayer.nickname || animationPlayer.name) : ''} onDone={clearAnimation} />

      {/* ── LINKER KOLOM (altijd): header + spelerkaarten ── */}
      <div className="flex flex-col shrink-0 md:w-72 md:border-r md:border-surface2 md:overflow-y-auto">

        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2 bg-surface shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-text-primary font-semibold">{gameTypeLabel}</span>
            <span className="text-text-secondary text-sm">
              Leg {game.currentLeg}
              {game.format === 'competition' ? ` · Set ${game.currentSet}` : ''}
            </span>
          </div>
          <button onPointerDown={undoLastVisit} className="flex items-center gap-1.5 p-2 touch-manipulation">
            <RotateCcw size={18} className="text-text-secondary" />
            <span className="text-text-secondary text-xs">Undo</span>
          </button>
        </div>

        {/* Player cards — rij op portrait, kolom op landscape */}
        <div className="flex gap-2 px-3 py-2 shrink-0 md:flex-col overflow-x-auto md:overflow-x-visible">
          {game.playerIds.map(pid => (
            <PlayerCard key={pid} pid={pid} landscape />
          ))}
        </div>

        {/* Pauze + Stop knoppen — in linker kolom op landscape */}
        <div className="hidden md:flex px-3 pb-3 pt-1 gap-2 mt-auto shrink-0">
          <button onPointerDown={handlePause}
            className="flex-1 py-2.5 flex items-center justify-center gap-2 bg-surface rounded-xl touch-manipulation active:bg-surface2 transition-colors">
            <Pause size={16} className="text-text-secondary" />
            <span className="text-text-secondary text-sm">Pauze</span>
          </button>
          <button onPointerDown={() => setShowAbandonConfirm(true)}
            className="px-4 py-2.5 flex items-center justify-center bg-surface rounded-xl touch-manipulation active:bg-red-900/40 transition-colors">
            <X size={16} className="text-text-secondary" />
          </button>
        </div>
      </div>

      {/* ── RECHTER KOLOM: invoer ── */}
      <div className="flex-1 flex flex-col overflow-hidden">

        {/* Checkout bar */}
        {!isCricket && currentPlayerId && (
          <div className="px-3 pt-2 pb-1 shrink-0">
            <CheckoutBar score={game.scores[currentPlayerId] ?? 0} suggestion={checkoutSuggestion} />
          </div>
        )}

        {/* Input mode toggle */}
        {!isCricket && (
          <div className="flex gap-1 px-3 pb-2 shrink-0">
            <button onPointerDown={() => setInputMode('total')}
              className={`flex-1 py-2 rounded-xl text-sm font-semibold touch-manipulation transition-colors ${inputMode === 'total' ? 'bg-accent text-black' : 'bg-surface2 text-text-secondary'}`}>
              Totaalscore
            </button>
            <button onPointerDown={() => setInputMode('dartboard')}
              className={`flex-1 py-2 rounded-xl text-sm font-semibold touch-manipulation transition-colors ${inputMode === 'dartboard' ? 'bg-accent text-black' : 'bg-surface2 text-text-secondary'}`}>
              Dartbord
            </button>
          </div>
        )}

        {/* Score input */}
        <div className="flex-1 overflow-y-auto px-3 pb-1">
          {isCricket ? <CricketInput /> : inputMode === 'total' ? <TotalScoreInput /> : <DartboardInput />}
        </div>

        {/* Pauze + Stop — alleen zichtbaar op portrait */}
        <div className="md:hidden px-3 pb-3 pt-1 flex gap-2 shrink-0">
          <button onPointerDown={handlePause}
            className="flex-1 py-2.5 flex items-center justify-center gap-2 bg-surface rounded-xl touch-manipulation active:bg-surface2 transition-colors">
            <Pause size={18} className="text-text-secondary" />
            <span className="text-text-secondary text-sm">Pauze</span>
          </button>
          <button onPointerDown={() => setShowAbandonConfirm(true)}
            className="px-4 py-2.5 flex items-center justify-center bg-surface rounded-xl touch-manipulation active:bg-red-900/40 transition-colors">
            <X size={18} className="text-text-secondary" />
          </button>
        </div>
      </div>

      {/* Afbreken bevestiging */}
      <AnimatePresence>
        {showAbandonConfirm && (
          <motion.div className="fixed inset-0 z-50 flex items-end justify-center"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-black/60" onPointerDown={() => setShowAbandonConfirm(false)} />
            <motion.div className="relative z-10 bg-surface rounded-t-3xl p-6 w-full max-w-lg space-y-4"
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25 }}>
              <h2 className="text-xl font-semibold text-text-primary">Potje afbreken?</h2>
              <p className="text-text-secondary text-sm">Het potje wordt niet opgeslagen.</p>
              <div className="flex gap-3">
                <Button variant="secondary" fullWidth onPointerDown={() => setShowAbandonConfirm(false)}>Annuleer</Button>
                <Button variant="primary" fullWidth onPointerDown={handleAbandon}>Afbreken</Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
