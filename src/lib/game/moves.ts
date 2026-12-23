import { RANKS, isInside, isLake, samePos } from './config';
import type { GameState, Move, Piece, Player, Pos } from './types';

const DIRECTIONS: Pos[] = [
  { row: -1, col: 0 },
  { row: 1, col: 0 },
  { row: 0, col: -1 },
  { row: 0, col: 1 },
];

/** Idas e voltas seguidas permitidas entre as mesmas duas casas. */
export const MAX_REPEATED_MOVES = 3;

export const pieceAt = (state: Pick<GameState, 'pieces'>, pos: Pos): Piece | undefined =>
  state.pieces.find((piece) => samePos(piece.pos, pos));

/** Casas alcançáveis pela geometria do movimento, sem a regra de repetição. */
function reachable(state: GameState, piece: Piece): Pos[] {
  if (RANKS[piece.rank].power === null) return [];
  const range = piece.rank === 'scout' ? Infinity : 1;
  const targets: Pos[] = [];

  for (const direction of DIRECTIONS) {
    for (let step = 1; step <= range; step++) {
      const pos = {
        row: piece.pos.row + direction.row * step,
        col: piece.pos.col + direction.col * step,
      };
      if (!isInside(state.mode, pos) || isLake(state.mode, pos)) break;
      const occupant = pieceAt(state, pos);
      if (occupant?.owner === piece.owner) break;
      targets.push(pos);
      if (occupant) break;
    }
  }
  return targets;
}

/** Verdadeiro se o movimento prolongaria um vai e vem além do limite. */
function isRepetition(state: GameState, piece: Piece, to: Pos): boolean {
  if (pieceAt(state, to)) return false; // atacar nunca é repetição
  const recent = state.recentMoves[piece.owner].slice(-MAX_REPEATED_MOVES);
  if (recent.length < MAX_REPEATED_MOVES) return false;

  let expected: Omit<Move, 'pieceId'> = { from: piece.pos, to };
  for (const move of recent.reverse()) {
    expected = { from: expected.to, to: expected.from };
    if (
      move.pieceId !== piece.id ||
      !samePos(move.from, expected.from) ||
      !samePos(move.to, expected.to)
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Todos os movimentos legais do jogador, por id de peça. A regra de repetição
 * é ignorada quando não sobra nenhuma outra jogada, para nunca travar o turno.
 */
export function legalMoves(state: GameState, player: Player): Record<string, Pos[]> {
  const all: [string, Pos[]][] = [];
  const allowed: [string, Pos[]][] = [];

  for (const piece of state.pieces) {
    if (piece.owner !== player) continue;
    const targets = reachable(state, piece);
    if (targets.length === 0) continue;
    all.push([piece.id, targets]);
    const fresh = targets.filter((to) => !isRepetition(state, piece, to));
    if (fresh.length > 0) allowed.push([piece.id, fresh]);
  }
  return Object.fromEntries(allowed.length > 0 ? allowed : all);
}

export const hasLegalMove = (state: GameState, player: Player): boolean =>
  state.pieces.some((piece) => piece.owner === player && reachable(state, piece).length > 0);
