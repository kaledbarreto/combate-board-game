'use client';

import { motion } from 'framer-motion';
import { PieceToken } from '@/components/board/PieceToken';
import { RANKS } from '@/lib/game';
import type { Combat, Combatant, Player } from '@/lib/game';

const REVEAL_DELAY = 0.8;

function verdict({ attacker, defender, outcome }: Combat, you: Player): string {
  if (outcome === 'both') return 'Empate: as duas saem';
  if (defender.rank === 'flag') return 'Bandeira capturada';
  if (defender.rank === 'bomb' && outcome === 'attacker') return 'Bomba desarmada';
  const winner = outcome === 'attacker' ? attacker : defender;
  return winner.owner === you ? 'Sua peça venceu' : 'O oponente venceu';
}

export function DuelOverlay({ combat, you }: { combat: Combat; you: Player }) {
  const fighter = (piece: Combatant, role: string, from: number, lost: boolean) => (
    <motion.div
      className="flex w-32 flex-col items-center"
      initial={{ x: from * 120, opacity: 0 }}
      animate={{ x: [from * 120, from * -14, 0], opacity: 1 }}
      transition={{ duration: 0.4, times: [0, 0.7, 1] }}
    >
      <motion.div
        className="size-28"
        animate={lost ? { opacity: 0.3, scale: 0.82, rotate: from * 10 } : { scale: 1.08 }}
        transition={{ delay: REVEAL_DELAY, duration: 0.3 }}
      >
        <PieceToken owner={piece.owner} rank={piece.rank} flipIn />
      </motion.div>
      <motion.div
        className="text-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6, duration: 0.2 }}
      >
        <p className="font-display text-xl leading-tight font-bold">{RANKS[piece.rank].name}</p>
        <p className="text-sm text-muted">{role}</p>
      </motion.div>
    </motion.div>
  );

  return (
    <motion.div
      data-testid="duel"
      role="status"
      className="fixed inset-0 z-20 flex items-center justify-center bg-black/65 p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
    >
      <div className="flex flex-col items-center gap-3 rounded-2xl bg-panel px-5 py-6 shadow-2xl">
        <div className="flex gap-2">
          {fighter(combat.attacker, 'Ataque', -1, combat.outcome !== 'attacker')}
          {fighter(combat.defender, 'Defesa', 1, combat.outcome !== 'defender')}
        </div>
        <motion.p
          className="font-display text-2xl font-bold text-brass"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: REVEAL_DELAY, duration: 0.2 }}
        >
          {verdict(combat, you)}
        </motion.p>
      </div>
    </motion.div>
  );
}
