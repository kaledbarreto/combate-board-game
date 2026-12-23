import { legalMoves } from './moves';
import type { Combat, Combatant, GameResult, GameState, ModeId, Piece, Player, Pos } from './types';

export type VisiblePiece = { hidden: false } & Piece;
export interface HiddenPiece {
  hidden: true;
  id: string;
  owner: Player;
  pos: Pos;
}
export type ViewPiece = VisiblePiece | HiddenPiece;

/** Tudo o que um jogador pode saber. É o único formato que chega ao cliente. */
export interface PlayerView {
  you: Player;
  mode: ModeId;
  phase: GameState['phase'];
  turn: Player;
  ready: Record<Player, boolean>;
  pieces: ViewPiece[];
  legalMoves: Record<string, Pos[]>;
  captured: Combatant[];
  /** Os três combates mais recentes, do mais antigo para o mais novo. */
  combats: Combat[];
  lastMove: GameState['lastMove'];
  result: GameResult | null;
}

export function viewFor(state: GameState, you: Player): PlayerView {
  const { mode, phase, turn, ready, captured, combats, lastMove, result } = state;
  const pieces = state.pieces
    // Na preparação o adversário não aparece: nem as trocas dele vazam.
    .filter((piece) => phase !== 'setup' || piece.owner === you)
    .map((piece): ViewPiece => {
      const visible = piece.owner === you || piece.revealed || phase === 'finished';
      if (visible) return { ...piece, hidden: false };
      return { id: piece.id, owner: piece.owner, pos: piece.pos, hidden: true };
    })
    // A ordem interna segue a patente; ordenar pelo id aleatório evita o vazamento.
    .sort((a, b) => (a.id < b.id ? -1 : 1));

  return {
    you,
    mode,
    phase,
    // Quem começa só é revelado quando a partida inicia.
    turn: phase === 'setup' ? you : turn,
    ready,
    pieces,
    legalMoves: phase === 'playing' && turn === you ? legalMoves(state, you) : {},
    captured,
    combats: combats.slice(-3),
    lastMove,
    result,
  };
}
