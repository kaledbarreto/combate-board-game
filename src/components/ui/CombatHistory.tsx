import { RANKS } from '@/lib/game';
import type { Combat, Combatant, Player } from '@/lib/game';

const Fighter = ({ piece, lost }: { piece: Combatant; lost: boolean }) => (
  <span
    className={`inline-flex h-7 min-w-6 items-center justify-center rounded px-0.5 font-display text-lg font-bold ${
      piece.owner === 'blue' ? 'bg-[#2c62ab]' : 'bg-[#b3362a]'
    } ${lost ? 'line-through opacity-50' : ''}`}
  >
    {RANKS[piece.rank].label}
  </span>
);

const describe = (combat: Combat, you: Player): string => {
  const { attacker, defender, outcome } = combat;
  const who = attacker.owner === you ? 'Você atacou' : 'O oponente atacou';
  const result = {
    attacker: 'o atacante venceu',
    defender: 'o defensor venceu',
    both: 'as duas peças saíram',
  }[outcome];
  return `${who}: ${RANKS[attacker.rank].name} contra ${RANKS[defender.rank].name}, ${result}`;
};

export function CombatHistory({ combats, you }: { combats: Combat[]; you: Player }) {
  if (combats.length === 0) return <p className="text-sm text-muted">Nenhum combate ainda</p>;
  return (
    <ol aria-label="Últimos combates" className="flex items-center gap-2 sm:gap-3">
      {[...combats].reverse().map((combat) => (
        <li key={combat.seq} aria-label={describe(combat, you)} className="flex items-center gap-0.5 sm:gap-1">
          <Fighter piece={combat.attacker} lost={combat.outcome !== 'attacker'} />
          <span aria-hidden className="text-sm text-muted">×</span>
          <Fighter piece={combat.defender} lost={combat.outcome !== 'defender'} />
        </li>
      ))}
    </ol>
  );
}
