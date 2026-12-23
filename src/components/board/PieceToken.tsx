'use client';

import { motion } from 'framer-motion';
import { RANKS } from '@/lib/game';
import type { Player, Rank } from '@/lib/game';
import { ArmyCrest, RankIcon } from './RankIcon';

interface Props {
  owner: Player;
  /** `null` mostra o verso: o cliente não conhece a patente. */
  rank: Rank | null;
  selected?: boolean;
  known?: boolean;
  /** Começa de costas e vira ao aparecer. */
  flipIn?: boolean;
}

export function PieceToken({ owner, rank, selected, known, flipIn }: Props) {
  const classes = ['token', owner === 'red' && 'token-red', selected && 'token-selected', known && 'token-known'];
  return (
    <div className={classes.filter(Boolean).join(' ')}>
      <motion.div
        className="token-flipper"
        initial={flipIn ? { rotateY: 180 } : false}
        animate={{ rotateY: rank ? 0 : 180 }}
        transition={{ duration: 0.45, delay: flipIn ? 0.35 : 0, ease: [0.3, 0, 0.2, 1] }}
      >
        <div className="token-face">
          {rank && (
            <>
              <span className="token-label">{RANKS[rank].label}</span>
              <RankIcon rank={rank} className="token-icon" />
            </>
          )}
        </div>
        <div className="token-face token-back">
          <ArmyCrest className="token-icon" />
        </div>
      </motion.div>
    </div>
  );
}
