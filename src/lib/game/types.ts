export type Player = 'blue' | 'red';
export type ModeId = 'classic' | 'quick';

export type Rank =
  | 'marshal'
  | 'general'
  | 'colonel'
  | 'major'
  | 'captain'
  | 'lieutenant'
  | 'sergeant'
  | 'miner'
  | 'scout'
  | 'spy'
  | 'bomb'
  | 'flag';

export interface Pos {
  row: number;
  col: number;
}

export interface Piece {
  id: string;
  owner: Player;
  rank: Rank;
  pos: Pos;
  /** Verdadeiro depois do primeiro combate: a patente passa a ser pública. */
  revealed: boolean;
}

export interface Move {
  pieceId: string;
  from: Pos;
  to: Pos;
}

export type CombatOutcome = 'attacker' | 'defender' | 'both';

export interface Combatant {
  id: string;
  owner: Player;
  rank: Rank;
}

export interface Combat {
  seq: number;
  attacker: Combatant;
  defender: Combatant;
  at: Pos;
  outcome: CombatOutcome;
}

export type WinReason = 'flag' | 'no-moves';

export interface GameResult {
  /** `null` quando os dois lados ficam sem movimentos ao mesmo tempo. */
  winner: Player | null;
  reason: WinReason;
}

export interface GameState {
  mode: ModeId;
  phase: 'setup' | 'playing' | 'finished';
  turn: Player;
  ready: Record<Player, boolean>;
  pieces: Piece[];
  captured: Combatant[];
  combats: Combat[];
  /** Últimos movimentos de cada jogador, usados na regra de repetição. */
  recentMoves: Record<Player, Move[]>;
  lastMove: { from: Pos; to: Pos } | null;
  result: GameResult | null;
}

export type GameAction =
  | { type: 'swap'; a: string; b: string }
  | { type: 'randomize' }
  | { type: 'ready' }
  | { type: 'unready' }
  | { type: 'move'; pieceId: string; to: Pos }
  | { type: 'rematch' };

export type ActionResult = { ok: true; state: GameState } | { ok: false; error: string };

/** Retorna um número em [0, 1). */
export type Rng = () => number;
