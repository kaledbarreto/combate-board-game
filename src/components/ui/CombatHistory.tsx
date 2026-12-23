import { RankSymbol } from '@/components/board/RankIcon';
import { RANKS } from '@/lib/game';
import type { Combat, Combatant, Player } from '@/lib/game';

const Fighter = ({ piece, lost }: { piece: Combatant; lost: boolean }) => (
  <span
    className={`inline-flex h-7 min-w-6 items-center justify-center rounded-md px-0.5 font-semibold text-white ${
      piece.owner === 'blue' ? 'bg-blue-team' : 'bg-red-team'
    } ${lost ? 'opacity-35' : ''}`}
  >
    {/^\d/.test(RANKS[piece.rank].label) ? (
      RANKS[piece.rank].label
    ) : (
      <RankSymbol rank={piece.rank} className="size-4.5" />
    )}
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
