'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { useSettings } from '@/lib/settings';

const EXPLOSION_COLORS = ['#ffb02e', '#ff6b35', '#ffe08a', '#8a93a0'];
const SPARK_COLORS = ['#ffe08a', '#ffffff'];

interface Props {
  kind: 'explosion' | 'sparks';
  /** Segundos até disparar. */
  delay: number;
}

/** Partículas que saem do centro do elemento pai, que precisa ser `relative`. */
export function Burst({ kind, delay }: Props) {
  const reducedMotion = useReducedMotion();
  const { effects } = useSettings();
  if (reducedMotion || !effects) return null;
  const isExplosion = kind === 'explosion';
  const count = isExplosion ? 28 : 10;
  const colors = isExplosion ? EXPLOSION_COLORS : SPARK_COLORS;

  return (
    <div data-burst={kind} aria-hidden className="pointer-events-none absolute top-1/2 left-1/2 z-10">
      {isExplosion && (
        <motion.span
          className="absolute -top-14 -left-14 size-28 rounded-full bg-[radial-gradient(circle,#fff_0%,#ffd36b_35%,#ff6b35_65%,transparent_72%)]"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: [0, 1.8, 2.3], opacity: [0, 1, 0] }}
          transition={{ delay, duration: 0.55, times: [0, 0.3, 1] }}
        />
      )}
      {Array.from({ length: count }, (_, index) => {
        // Distâncias e tamanhos variam por índice, para não formar um círculo perfeito.
        const angle = (index / count) * Math.PI * 2 + (index % 3) * 0.2;
        const distance = (isExplosion ? 85 : 34) + ((index * 37) % (isExplosion ? 90 : 26));
        const size = isExplosion ? 10 + ((index * 5) % 13) : 5;
        return (
          <motion.span
            key={index}
            className="absolute rounded-full"
            style={{ width: size, height: size, top: -size / 2, left: -size / 2, background: colors[index % colors.length] }}
            initial={{ x: 0, y: 0, opacity: 0, scale: 1 }}
            animate={{
              x: Math.cos(angle) * distance,
              y: Math.sin(angle) * distance + (isExplosion ? 24 : 0),
              opacity: [0, 1, 0],
              scale: isExplosion ? 0.45 : 0.3,
            }}
            transition={{ delay, duration: isExplosion ? 0.8 : 0.35, ease: 'easeOut', opacity: { delay, duration: isExplosion ? 0.8 : 0.35, times: [0, 0.05, 1], ease: 'easeIn' } }}
          />
        );
      })}
    </div>
  );
}
