'use client';

import { motion } from 'framer-motion';
import { RANKS } from '@/lib/game';
import type { Player, Rank } from '@/lib/game';
import { ArmyCrest, RankInsignia, RankSymbol, hasSymbol } from './RankIcon';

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
  // As especiais mostram o símbolo; Sapador e Batedor levam também a força no canto.
  const isSpecial = rank !== null && hasSymbol(rank);
  const isFixed = rank !== null && RANKS[rank].power === null;
  const hasCorner = rank === 'miner' || rank === 'scout';
  const classes = [
    'token',
    owner === 'red' && 'token-red',
    selected && 'token-selected',
    known && 'token-known',
    isFixed && 'token-fixed',
    hasCorner && 'token-has-corner',
  ];
  return (
    <div className={classes.filter(Boolean).join(' ')}>
      <motion.div
        className="token-flipper"
        initial={flipIn ? { rotateY: 180 } : false}
        animate={{ rotateY: rank ? 0 : 180 }}
        transition={{ duration: 0.45, delay: flipIn ? 0.35 : 0, ease: [0.3, 0, 0.2, 1] }}
      >
        <div className="token-face">
          {rank && isSpecial && <RankSymbol rank={rank} className="token-symbol" />}
          {rank && hasCorner && <span className="token-corner">{RANKS[rank].label}</span>}
          {rank && !isSpecial && (
            <>
              <span className="token-number">{RANKS[rank].label}</span>
              <RankInsignia rank={rank} className="token-insignia" />
            </>
          )}
        </div>
        <div className="token-face token-back">
          <ArmyCrest className="token-crest" />
        </div>
      </motion.div>
    </div>
  );
}
