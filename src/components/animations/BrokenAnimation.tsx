import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface BrokenAnimationProps {
  visible: boolean;
  playerName: string;
  onDone: () => void;
}

const EASE = [0.2, 0.8, 0.2, 1] as const;

export function BrokenAnimation({ visible, playerName, onDone }: BrokenAnimationProps) {
  useEffect(() => {
    if (visible) {
      const t = setTimeout(onDone, 3000);
      return () => clearTimeout(t);
    }
  }, [visible, onDone]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/80"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <motion.div
            className="text-center"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25, ease: EASE }}
          >
            <div className="score-display text-danger text-7xl leading-none">{playerName}</div>
            <div className="text-danger text-3xl font-semibold mt-3">is gebroken</div>
          </motion.div>
          <motion.div
            className="mt-8 text-text-secondary text-lg"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.2 }}
          >
            Eerste speler verliest het potje
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
