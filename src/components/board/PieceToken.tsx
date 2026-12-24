'use client';

import { motion } from 'framer-motion';
import { RANKS } from '@/lib/game';
import type { Player, Rank } from '@/lib/game';
import { ArmyCrest, RankIcon, RankInsignia } from './RankIcon';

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
  // Espião, Bomba e Bandeira valem pelo símbolo; as demais levam a força no canto.
  const strength = rank !== null && /^\d+$/.test(RANKS[rank].label) ? RANKS[rank].label : null;
  const classes = [
    'token',
    owner === 'red' && 'token-red',
    selected && 'token-selected',
    known && 'token-known',
    rank !== null && RANKS[rank].power === null && 'token-fixed',
    strength && 'token-numbered',
    strength && strength.length > 1 && 'token-wide',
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
          {rank && (
            <>
              {strength && <span className="token-number">{strength}</span>}
              <RankIcon rank={rank} className="token-icon" />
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
