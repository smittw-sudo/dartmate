import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface LegWonAnimationProps {
  visible: boolean;
  playerName: string;
  onDone: () => void;
}

const EASE = [0.2, 0.8, 0.2, 1] as const;

export function LegWonAnimation({ visible, playerName, onDone }: LegWonAnimationProps) {
  useEffect(() => {
    if (visible) {
      const t = setTimeout(onDone, 2000);
      return () => clearTimeout(t);
    }
  }, [visible, onDone]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 pointer-events-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <motion.div
            className="flex flex-col items-center gap-2 bg-surface rounded-3xl px-12 py-10 border border-accent/40"
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.25, ease: EASE }}
          >
            <div className="score-display text-5xl text-text-primary">{playerName}</div>
            <div className="text-accent font-semibold text-lg">wint deze leg</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
