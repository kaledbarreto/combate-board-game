'use client';

import { PieceToken } from '@/components/board/PieceToken';
import { MODES, RANKS, RANK_ORDER, opponentOf } from '@/lib/game';
import type { Player, PlayerView } from '@/lib/game';
import { Modal } from './Modal';

export function PiecesDrawer({ view, onClose }: { view: PlayerView; onClose: () => void }) {
  const { army } = MODES[view.mode];
  const sides: { owner: Player; label: string }[] = [
    { owner: view.you, label: 'Você' },
    { owner: opponentOf(view.you), label: 'Oponente' },
  ];
  return (
    <Modal title="Peças restantes" onClose={onClose}>
      <div className="grid grid-cols-2 gap-6">
        {sides.map(({ owner, label }) => (
          <section key={owner} aria-label={label}>
            <h3 className={`mb-2 font-semibold ${owner === 'blue' ? 'text-blue-team' : 'text-red-team'}`}>{label}</h3>
            <ul>
              {RANK_ORDER.filter((rank) => army[rank] > 0).map((rank) => {
                const lost = view.captured.filter((piece) => piece.owner === owner && piece.rank === rank).length;
                const left = army[rank] - lost;
                return (
                  <li key={rank} className="flex items-center gap-2">
                    <div className={`size-10 shrink-0 ${left === 0 ? 'opacity-35' : ''}`}>
                      <PieceToken owner={owner} rank={rank} />
                    </div>
                    <span className="min-w-0 flex-1 truncate text-sm">{RANKS[rank].name}</span>
                    <span className="font-display text-lg font-semibold tabular-nums">{left}/{army[rank]}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </Modal>
  );
}
