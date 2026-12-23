'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Crosshair } from 'lucide-react';
import { MODES, RANKS, isLake, samePos } from '@/lib/game';
import type { ModeId, PlayerView, Pos, ViewPiece } from '@/lib/game';
import { PieceToken } from './PieceToken';

interface Props {
  view: PlayerView;
  selectedId: string | null;
  targets: Pos[];
  disabled: boolean;
  onCellTap: (pos: Pos, piece: ViewPiece | undefined) => void;
}

/** Junta casas vizinhas de lago em retângulos, para desenhar cada lago inteiro. */
function lakeAreas(mode: ModeId) {
  const { lakes } = MODES[mode];
  return lakes
    .filter(({ row, col }) => !isLake(mode, { row: row - 1, col }) && !isLake(mode, { row, col: col - 1 }))
    .map(({ row, col }) => {
      let rows = 1;
      let cols = 1;
      while (isLake(mode, { row: row + rows, col })) rows++;
      while (isLake(mode, { row, col: col + cols })) cols++;
      return { row, col, rows, cols };
    });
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
          if (isLake(view.mode, pos)) return <div key={key} aria-hidden />;
          const piece = view.pieces.find((candidate) => samePos(candidate.pos, pos));
          const isTarget = targets.some((target) => samePos(target, pos));
          const isTrail =
            view.lastMove && (samePos(view.lastMove.from, pos) || samePos(view.lastMove.to, pos));
          return (
            <button
              key={key}
              type="button"
              data-pos={`${pos.row},${pos.col}`}
              className={`cell ${isTrail ? 'cell-trail' : ''}`}
              disabled={disabled}
              aria-label={describe(pos, piece, isTarget)}
              aria-pressed={piece ? piece.id === selectedId : undefined}
              onClick={() => onCellTap(pos, piece)}
            />
          );
        })}
      </div>

      <div className="pointer-events-none absolute inset-0">
        {/* O mapa é simétrico: os lagos ficam no mesmo lugar para os dois lados. */}
        {lakeAreas(view.mode).map(({ row, col, rows, cols }) => (
          <div
            key={`${row}-${col}`}
            className="lake"
            style={{
              top: `${(row * 100) / size}%`,
              left: `${(col * 100) / size}%`,
              width: `${(cols * 100) / size}%`,
              height: `${(rows * 100) / size}%`,
            }}
          >
            <svg viewBox="0 0 40 40" preserveAspectRatio="xMidYMid meet" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
              <path d="M9 17q3.7-3.500 7.300 0t7.400 0 7.300 0M9 24q3.7-3.500 7.300 0t7.400 0 7.300 0" />
            </svg>
          </div>
        ))}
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
                <span className="mark-attack">
                  <Crosshair strokeWidth={2.5} aria-hidden />
                </span>
              ) : (
                <span className="size-[30%] rounded-full bg-[#189a55]" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
