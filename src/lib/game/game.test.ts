import { describe, expect, it } from 'vitest';
import {
  MODES, applyAction, armySize, createGame, homeRowsOf, isLake, samePos, viewFor,
} from '.';
import type { GameAction, GameState, ModeId, Piece, Player, Pos, Rank, Rng } from '.';
import { resolveCombat } from './combat';
import { legalMoves } from './moves';

/** Gerador determinístico (mulberry32). */
const seeded = (seed: number): Rng => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};

const at = (row: number, col: number): Pos => ({ row, col });
const piece = (id: string, owner: Player, rank: Rank, row: number, col: number): Piece => ({
  id, owner, rank, pos: at(row, col), revealed: false,
});
const board = (pieces: Piece[], turn: Player = 'blue', mode: ModeId = 'classic'): GameState => ({
  ...createGame(mode, seeded(1)), phase: 'playing', turn, pieces,
});
const play = (state: GameState, player: Player, action: GameAction): GameState => {
  const result = applyAction(state, player, action, seeded(7));
  if (!result.ok) throw new Error(result.error);
  return result.state;
};
const move = (state: GameState, player: Player, pieceId: string, row: number, col: number) =>
  play(state, player, { type: 'move', pieceId, to: at(row, col) });

describe.each(['classic', 'quick'] as const)('formação aleatória (%s)', (mode) => {
  it('usa o exército completo nas fileiras certas e protege a bandeira', () => {
    const { size, homeRows, army } = MODES[mode];
    expect(armySize(mode)).toBe(size * homeRows);

    for (let seed = 0; seed < 200; seed++) {
      const state = createGame(mode, seeded(seed));
      for (const owner of ['blue', 'red'] as const) {
        const own = state.pieces.filter((p) => p.owner === owner);
        const rows = homeRowsOf(mode, owner);
        expect(new Set(own.map((p) => `${p.pos.row},${p.pos.col}`)).size).toBe(armySize(mode));
        expect(own.every((p) => rows.includes(p.pos.row))).toBe(true);
        for (const [rank, count] of Object.entries(army)) {
          expect(own.filter((p) => p.rank === rank)).toHaveLength(count);
        }
        const flag = own.find((p) => p.rank === 'flag')!;
        expect(flag.pos.row).toBe(rows.at(-1));
        const guards = own.filter(
          (p) => p.rank === 'bomb' &&
            Math.abs(p.pos.row - flag.pos.row) + Math.abs(p.pos.col - flag.pos.col) === 1,
        );
        expect(guards.length).toBeGreaterThanOrEqual(2);
        expect(Object.keys(legalMoves(state, owner)).length).toBeGreaterThan(0);
      }
    }
  });
});

describe('preparação', () => {
  it('troca peças próprias e recusa as do adversário', () => {
    const state = createGame('quick', seeded(2));
    const [a, b] = state.pieces.filter((p) => p.owner === 'blue');
    const enemy = state.pieces.find((p) => p.owner === 'red')!;
    const next = play(state, 'blue', { type: 'swap', a: a.id, b: b.id });
    expect(next.pieces.find((p) => p.id === a.id)!.pos).toEqual(b.pos);
    expect(next.pieces.find((p) => p.id === b.id)!.pos).toEqual(a.pos);
    expect(applyAction(state, 'blue', { type: 'swap', a: a.id, b: enemy.id }).ok).toBe(false);
  });

  it('só começa com os dois prontos, trava a formação e troca os ids', () => {
    const state = createGame('quick', seeded(3));
    const waiting = play(state, 'blue', { type: 'ready' });
    expect(waiting.phase).toBe('setup');
    expect(applyAction(waiting, 'blue', { type: 'randomize' }).ok).toBe(false);
    expect(play(waiting, 'blue', { type: 'unready' }).ready.blue).toBe(false);
    const started = play(waiting, 'red', { type: 'ready' });
    expect(started.phase).toBe('playing');
    const before = new Set(state.pieces.map((p) => p.id));
    expect(started.pieces.some((p) => before.has(p.id))).toBe(false);
  });

  it('recusa formação sem nenhuma peça que possa sair', () => {
    const state = createGame('classic', seeded(4));
    let own = state.pieces.filter((p) => p.owner === 'blue');
    let current = state;
    for (const col of [0, 1, 4, 5, 8, 9]) {
      const target = own.find((p) => samePos(p.pos, at(6, col)))!;
      const bomb = own.find((p) => p.rank === 'bomb' && ![0, 1, 4, 5, 8, 9].some((c) => c < col && samePos(p.pos, at(6, c))))!;
      current = play(current, 'blue', { type: 'swap', a: target.id, b: bomb.id });
      own = current.pieces.filter((p) => p.owner === 'blue');
    }
    expect(applyAction(current, 'blue', { type: 'ready' }).ok).toBe(false);
  });
});

describe('movimento', () => {
  const targets = (state: GameState, id: string) =>
    (legalMoves(state, 'blue')[id] ?? []).map((p) => `${p.row},${p.col}`).sort();

  it('anda uma casa na ortogonal e não entra em lago nem em peça própria', () => {
    const state = board([piece('a', 'blue', 'major', 4, 1), piece('b', 'blue', 'bomb', 5, 1)]);
    expect(targets(state, 'a')).toEqual(['3,1', '4,0']);
    expect(targets(state, 'b')).toEqual([]);
  });

  it('batedor corre em linha reta e para na primeira peça inimiga', () => {
    const state = board([
      piece('a', 'blue', 'scout', 6, 0), piece('e', 'red', 'major', 3, 0),
      piece('f', 'red', 'major', 2, 0), piece('g', 'blue', 'flag', 6, 3),
    ]);
    expect(targets(state, 'a')).toEqual(['3,0', '4,0', '5,0', '6,1', '6,2', '7,0', '8,0', '9,0']);
  });

  it('recusa jogar fora da vez, com peça alheia ou para casa inválida', () => {
    const state = board([piece('a', 'blue', 'major', 6, 0), piece('e', 'red', 'major', 3, 0)]);
    const attempt = (player: Player, pieceId: string, to: Pos) =>
      applyAction(state, player, { type: 'move', pieceId, to }).ok;
    expect(attempt('red', 'e', at(4, 0))).toBe(false);
    expect(attempt('blue', 'e', at(4, 0))).toBe(false);
    expect(attempt('blue', 'a', at(5, 1))).toBe(false);
    expect(attempt('blue', 'a', at(4, 0))).toBe(false);
  });

  it('bloqueia o quarto vai e vem seguido, mas não outros movimentos', () => {
    let state = board([
      piece('a', 'blue', 'major', 6, 0), piece('b', 'blue', 'major', 9, 9),
      piece('e', 'red', 'major', 0, 0), piece('f', 'red', 'major', 0, 9),
    ]);
    state = move(state, 'blue', 'a', 5, 0);
    state = move(state, 'red', 'e', 1, 0);
    state = move(state, 'blue', 'a', 6, 0);
    state = move(state, 'red', 'e', 1, 1);
    state = move(state, 'blue', 'a', 5, 0);
    state = move(state, 'red', 'e', 1, 2);
    expect(targets(state, 'a')).toEqual(['4,0', '5,1']);
    state = move(state, 'blue', 'b', 8, 9);
    state = move(state, 'red', 'e', 1, 3);
    expect(targets(state, 'a')).toContain('6,0');
  });
});

describe('combate', () => {
  it.each<[Rank, Rank, string]>([
    ['general', 'marshal', 'defender'],
    ['marshal', 'general', 'attacker'],
    ['major', 'major', 'both'],
    ['spy', 'marshal', 'attacker'],
    ['marshal', 'spy', 'attacker'],
    ['spy', 'scout', 'defender'],
    ['spy', 'spy', 'both'],
    ['marshal', 'bomb', 'defender'],
    ['miner', 'bomb', 'attacker'],
    ['scout', 'flag', 'attacker'],
  ])('%s ataca %s: %s', (attacker, defender, outcome) => {
    expect(resolveCombat(attacker, defender)).toBe(outcome);
  });

  const extras = [piece('x', 'blue', 'major', 9, 9), piece('y', 'red', 'major', 0, 9)];

  it('sapador desarma a bomba e ocupa a casa', () => {
    const state = board([piece('a', 'blue', 'miner', 5, 0), piece('e', 'red', 'bomb', 4, 0), ...extras]);
    const next = move(state, 'blue', 'a', 4, 0);
    expect(next.pieces.find((p) => p.id === 'a')).toMatchObject({ pos: at(4, 0), revealed: true });
    expect(next.pieces.some((p) => p.id === 'e')).toBe(false);
    expect(next.captured).toEqual([{ id: 'e', owner: 'red', rank: 'bomb' }]);
    expect(next.turn).toBe('red');
  });

  it('atacante derrotado sai e o defensor fica onde estava; empate remove os dois', () => {
    const lost = move(board([piece('a', 'blue', 'scout', 5, 0), piece('e', 'red', 'bomb', 4, 0), ...extras]), 'blue', 'a', 4, 0);
    expect(lost.pieces.some((p) => p.id === 'a')).toBe(false);
    expect(lost.pieces.find((p) => p.id === 'e')).toMatchObject({ pos: at(4, 0), revealed: true });
    const tie = move(board([piece('a', 'blue', 'scout', 5, 0), piece('e', 'red', 'scout', 4, 0), ...extras]), 'blue', 'a', 4, 0);
    expect(tie.pieces.map((p) => p.id)).toEqual(['x', 'y']);
  });
});

describe('fim de jogo', () => {
  it('capturar a bandeira vence e permite revanche', () => {
    const state = board([piece('a', 'blue', 'scout', 5, 0), piece('e', 'red', 'flag', 4, 0), piece('y', 'red', 'major', 0, 9)]);
    const next = move(state, 'blue', 'a', 4, 0);
    expect(next).toMatchObject({ phase: 'finished', result: { winner: 'blue', reason: 'flag' } });
    expect(play(next, 'red', { type: 'rematch' }).phase).toBe('setup');
  });

  it('adversário sem movimentos perde; se ninguém puder jogar, empata', () => {
    const base = [piece('a', 'blue', 'scout', 5, 0), piece('e', 'red', 'scout', 4, 0), piece('f', 'red', 'flag', 0, 0)];
    expect(move(board([...base, piece('b', 'blue', 'major', 9, 9)]), 'blue', 'a', 4, 0).result)
      .toEqual({ winner: 'blue', reason: 'no-moves' });
    expect(move(board([...base, piece('b', 'blue', 'flag', 9, 9)]), 'blue', 'a', 4, 0).result)
      .toEqual({ winner: null, reason: 'no-moves' });
  });
});

describe('visão do jogador (anti-trapaça)', () => {
  it('oculta o adversário na preparação e só expõe id, dono e posição em jogo', () => {
    let state = createGame('classic', seeded(5));
    expect(viewFor(state, 'blue').pieces.every((p) => p.owner === 'blue')).toBe(true);
    state = play(play(state, 'blue', { type: 'ready' }), 'red', { type: 'ready' });

    const view = viewFor(state, 'blue');
    const enemies = view.pieces.filter((p) => p.owner === 'red');
    expect(enemies).toHaveLength(40);
    for (const enemy of enemies) {
      expect(Object.keys(enemy).sort()).toEqual(['hidden', 'id', 'owner', 'pos']);
    }
    const ids = view.pieces.map((p) => p.id);
    expect(ids).toEqual([...ids].sort());
  });

  it('partidas aleatórias completas mantêm as regras e nunca vazam patentes', () => {
    for (let seed = 0; seed < 30; seed++) {
      const rng = seeded(seed + 100);
      const mode: ModeId = seed % 2 ? 'classic' : 'quick';
      let state = createGame(mode, rng);
      state = play(play(state, 'blue', { type: 'ready' }), 'red', { type: 'ready' });

      for (let turn = 0; turn < 400 && state.phase === 'playing'; turn++) {
        const player = state.turn;
        const view = viewFor(state, player);
        const revealed = new Set(state.pieces.filter((p) => p.revealed).map((p) => p.id));
        for (const p of view.pieces) {
          if (p.owner !== player) expect(p.hidden).toBe(!revealed.has(p.id));
        }
        const options = Object.entries(view.legalMoves).flatMap(([id, list]) => list.map((to) => ({ id, to })));
        expect(options.length).toBeGreaterThan(0);
        const choice = options[Math.floor(rng() * options.length)];
        state = move(state, player, choice.id, choice.to.row, choice.to.col);
        expect(state.pieces.some((p) => isLake(mode, p.pos))).toBe(false);
        expect(state.pieces.length + state.captured.length).toBe(armySize(mode) * 2);
      }
    }
  });
});
