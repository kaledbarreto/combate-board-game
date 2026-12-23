import { opponentOf, samePos } from './config';
import { resolveCombat } from './combat';
import { createFormation } from './formation';
import { MAX_REPEATED_MOVES, hasLegalMove, legalMoves, pieceAt } from './moves';
import { cryptoRng, randomId } from './random';
import type {
  ActionResult, Combat, Combatant, GameAction, GameResult, GameState, ModeId, Piece, Player, Pos, Rng,
} from './types';

const fail = (error: string): ActionResult => ({ ok: false, error });
const done = (state: GameState): ActionResult => ({ ok: true, state });

export function createGame(mode: ModeId, rng: Rng = cryptoRng): GameState {
  return {
    mode,
    phase: 'setup',
    turn: rng() < 0.5 ? 'blue' : 'red',
    ready: { blue: false, red: false },
    pieces: [...createFormation(mode, 'blue', rng), ...createFormation(mode, 'red', rng)],
    captured: [],
    combats: [],
    recentMoves: { blue: [], red: [] },
    lastMove: null,
    result: null,
  };
}

/** Aplica a ação de um jogador. Nunca altera o estado recebido. */
export function applyAction(
  state: GameState,
  player: Player,
  action: GameAction,
  rng: Rng = cryptoRng,
): ActionResult {
  switch (action.type) {
    case 'swap':
    case 'randomize':
    case 'ready':
    case 'unready':
      return applySetup(state, player, action, rng);
    case 'move':
      return applyMove(state, player, action.pieceId, action.to);
    case 'rematch':
      if (state.phase !== 'finished') return fail('A partida ainda não terminou.');
      return done(createGame(state.mode, rng));
  }
}

function applySetup(
  state: GameState,
  player: Player,
  action: Extract<GameAction, { type: 'swap' | 'randomize' | 'ready' | 'unready' }>,
  rng: Rng,
): ActionResult {
  if (state.phase !== 'setup') return fail('A preparação já terminou.');
  if (action.type === 'unready') {
    return done({ ...state, ready: { ...state.ready, [player]: false } });
  }
  if (state.ready[player]) return fail('Você já confirmou sua formação.');

  if (action.type === 'randomize') {
    const others = state.pieces.filter((piece) => piece.owner !== player);
    return done({ ...state, pieces: [...others, ...createFormation(state.mode, player, rng)] });
  }

  if (action.type === 'swap') {
    const own = state.pieces.filter((piece) => piece.owner === player);
    const a = own.find((piece) => piece.id === action.a);
    const b = own.find((piece) => piece.id === action.b);
    if (!a || !b) return fail('Só é possível trocar suas próprias peças.');
    const pieces = state.pieces.map((piece) => {
      if (piece.id === a.id) return { ...piece, pos: b.pos };
      if (piece.id === b.id) return { ...piece, pos: a.pos };
      return piece;
    });
    return done({ ...state, pieces });
  }

  if (!hasLegalMove(state, player)) {
    return fail('Deixe na frente ao menos uma peça que possa se mover.');
  }
  const ready = { ...state.ready, [player]: true };
  if (!ready[opponentOf(player)]) return done({ ...state, ready });
  // Ids novos: ninguém consegue ligar as peças em jogo às trocas da preparação.
  const pieces = state.pieces.map((piece) => ({ ...piece, id: randomId(rng) }));
  return done({ ...state, ready, pieces, phase: 'playing' });
}

const toCombatant = ({ id, owner, rank }: Piece): Combatant => ({ id, owner, rank });

function applyMove(state: GameState, player: Player, pieceId: string, to: Pos): ActionResult {
  if (state.phase !== 'playing') return fail('A partida não está em andamento.');
  if (state.turn !== player) return fail('Ainda não é a sua vez.');

  const piece = state.pieces.find((candidate) => candidate.id === pieceId);
  if (!piece || piece.owner !== player) return fail('Essa peça não é sua.');
  const targets = legalMoves(state, player)[pieceId] ?? [];
  if (!targets.some((target) => samePos(target, to))) return fail('Movimento inválido.');

  const from = piece.pos;
  const target: Pos = { row: to.row, col: to.col };
  const defender = pieceAt(state, target);
  let pieces = state.pieces.map((other) => (other === piece ? { ...piece, pos: target } : other));
  let { captured, combats } = state;
  let flagCaptured = false;

  if (defender) {
    const combat: Combat = {
      seq: (combats.at(-1)?.seq ?? 0) + 1,
      attacker: toCombatant(piece),
      defender: toCombatant(defender),
      at: target,
      outcome: resolveCombat(piece.rank, defender.rank),
    };
    const losers = [
      ...(combat.outcome !== 'attacker' ? [combat.attacker] : []),
      ...(combat.outcome !== 'defender' ? [combat.defender] : []),
    ];
    pieces = pieces
      .filter((other) => !losers.some((loser) => loser.id === other.id))
      .map((other) =>
        other.id === piece.id || other.id === defender.id ? { ...other, revealed: true } : other,
      );
    combats = [...combats, combat];
    captured = [...captured, ...losers];
    flagCaptured = defender.rank === 'flag';
  }

  const next: GameState = {
    ...state,
    pieces,
    captured,
    combats,
    turn: opponentOf(player),
    lastMove: { from, to: target },
    recentMoves: {
      ...state.recentMoves,
      [player]: [...state.recentMoves[player], { pieceId, from, to: target }].slice(-MAX_REPEATED_MOVES),
    },
  };
  const result: GameResult | null = flagCaptured ? { winner: player, reason: 'flag' } : findStalemate(next);
  return done(result ? { ...next, phase: 'finished', result } : next);
}

/** Quem está na vez perde se não puder jogar; se ninguém puder, é empate. */
function findStalemate(state: GameState): GameResult | null {
  if (hasLegalMove(state, state.turn)) return null;
  const other = opponentOf(state.turn);
  return { winner: hasLegalMove(state, other) ? other : null, reason: 'no-moves' };
}
