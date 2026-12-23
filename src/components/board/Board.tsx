'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Crosshair } from 'lucide-react';
import { MODES, RANKS, isLake, samePos } from '@/lib/game';
import type { PlayerView, Pos, ViewPiece } from '@/lib/game';
import { PieceToken } from './PieceToken';

interface Props {
  view: PlayerView;
  selectedId: string | null;
  targets: Pos[];
  disabled: boolean;
  onCellTap: (pos: Pos, piece: ViewPiece | undefined) => void;
}

export function Board({ view, selectedId, targets, disabled, onCellTap }: Props) {
  const { size } = MODES[view.mode];
  // Cada jogador vê o próprio exército embaixo.
  const flipped = view.you === 'red';
  const toScreen = (pos: Pos): Pos =>
    flipped ? { row: size - 1 - pos.row, col: size - 1 - pos.col } : pos;

  const cells = Array.from({ length: size * size }, (_, index) =>
    toScreen({ row: Math.floor(index / size), col: index % size }),
  );

  const describe = (pos: Pos, piece: ViewPiece | undefined, isTarget: boolean): string => {
    const screen = toScreen(pos);
    const place = `Fileira ${screen.row + 1}, coluna ${screen.col + 1}`;
    const team = piece?.owner === view.you ? 'sua peça' : 'peça inimiga';
    const content = !piece ? 'vazia' : piece.hidden ? `${team} oculta` : `${team}, ${RANKS[piece.rank].name}`;
    const action = isTarget ? (piece ? ', atacar' : ', mover para cá') : '';
    return `${place}: ${content}${action}`;
  };

  return (
    <div className="board" data-testid="board">
      <div className="board-grid" style={{ gridTemplate: `repeat(${size}, 1fr) / repeat(${size}, 1fr)` }}>
        {cells.map((pos) => {
          const key = `${pos.row}-${pos.col}`;
          if (isLake(view.mode, pos)) return <div key={key} className="cell cell-lake" />;
          const piece = view.pieces.find((candidate) => samePos(candidate.pos, pos));
          const isTarget = targets.some((target) => samePos(target, pos));
          const isTrail =
            view.lastMove && (samePos(view.lastMove.from, pos) || samePos(view.lastMove.to, pos));
          return (
            <button
              key={key}
              type="button"
              data-pos={`${pos.row},${pos.col}`}
              className={`cell ${(pos.row + pos.col) % 2 ? 'cell-alt' : ''} ${isTrail ? 'cell-trail' : ''}`}
              disabled={disabled}
              aria-label={describe(pos, piece, isTarget)}
              aria-pressed={piece ? piece.id === selectedId : undefined}
              onClick={() => onCellTap(pos, piece)}
            />
          );
        })}
      </div>

      <div className="pointer-events-none absolute inset-0">
        <AnimatePresence>
          {view.pieces.map((piece) => {
            const { row, col } = toScreen(piece.pos);
            const position = { x: `${col * 100}%`, y: `${row * 100}%` };
            const isOwn = piece.owner === view.you;
            return (
              <motion.div
                key={piece.id}
                data-piece={piece.id}
                className="absolute top-0 left-0"
                style={{ width: `${100 / size}%`, height: `${100 / size}%`, zIndex: piece.id === selectedId ? 2 : 1 }}
                initial={{ ...position, opacity: 0 }}
                animate={{ ...position, opacity: 1 }}
                exit={{ opacity: 0, scale: 0.5 }}
                transition={{ type: 'spring', stiffness: 420, damping: 36, opacity: { duration: 0.2 } }}
              >
                <PieceToken
                  owner={piece.owner}
                  rank={piece.hidden ? null : piece.rank}
                  selected={piece.id === selectedId}
                  known={isOwn && !piece.hidden && piece.revealed && view.phase === 'playing'}
                />
              </motion.div>
            );
          })}
        </AnimatePresence>

        {targets.map((target) => {
          const { row, col } = toScreen(target);
          const isAttack = view.pieces.some((piece) => samePos(piece.pos, target));
          return (
            <div
              key={`${target.row}-${target.col}`}
              className="absolute z-[3] flex items-center justify-center"
              style={{
                width: `${100 / size}%`,
                height: `${100 / size}%`,
                top: `${(row * 100) / size}%`,
                left: `${(col * 100) / size}%`,
              }}
            >
              {isAttack ? (
                <span className="flex size-4/5 items-center justify-center rounded-full bg-black/45">
                  <Crosshair className="size-full text-[#ff5a45]" strokeWidth={2.5} aria-hidden />
                </span>
              ) : (
                <span className="size-[34%] rounded-full border-2 border-white bg-[#1f8a3b] shadow" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
