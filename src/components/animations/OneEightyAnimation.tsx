import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface OneEightyAnimationProps {
  visible: boolean;
  playerName: string;
  onDone: () => void;
}

const EASE = [0.2, 0.8, 0.2, 1] as const;

export function OneEightyAnimation({ visible, playerName, onDone }: OneEightyAnimationProps) {
  useEffect(() => {
    if (visible) {
      const t = setTimeout(onDone, 2500);
      return () => clearTimeout(t);
    }
  }, [visible, onDone]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/75 pointer-events-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <motion.div
            className="score-display text-accent leading-none text-[clamp(120px,32vw,220px)]"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25, ease: EASE }}
          >
            180
          </motion.div>

          {/* Drie pijlen, drie keer triple 20 */}
          <motion.div
            className="flex gap-2 mt-4"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.2, ease: EASE }}
          >
            {[0, 1, 2].map(i => (
              <span key={i} className="score-display text-xl px-3 py-1 rounded-lg bg-accent/15 text-accent">T20</span>
            ))}
          </motion.div>

          <motion.div
            className="text-2xl text-text-primary mt-6 font-semibold"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.25, duration: 0.2 }}
          >
            {playerName}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
