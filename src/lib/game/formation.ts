import { MODES, homeRowsOf } from './config';
import { randomId, randomInt, shuffle } from './random';
import type { ModeId, Piece, Player, Pos, Rank, Rng } from './types';

/** Profundidade preferida de cada patente: 0 = linha de frente, 1 = retaguarda. */
const PREFERRED_DEPTH: Partial<Record<Rank, number>> = {
  scout: 0.3,
  major: 0.2,
  captain: 0.3,
  colonel: 0.3,
  lieutenant: 0.4,
  sergeant: 0.45,
  marshal: 0.45,
  general: 0.4,
  spy: 0.65,
  miner: 0.8,
};
const DEPTH_NOISE = 0.6;

/**
 * Formação aleatória com bom senso: Bandeira na última fileira, Bombas nas
 * casas vizinhas a ela, Sapadores mais atrás e peças de ataque na frente.
 */
export function createFormation(mode: ModeId, owner: Player, rng: Rng): Piece[] {
  const { size, army } = MODES[mode];
  const rows = homeRowsOf(mode, owner);
  const placed: { rank: Rank; depth: number; col: number }[] = [];

  let free = rows.flatMap((_, depth) => Array.from({ length: size }, (_, col) => ({ depth, col })));
  const place = (rank: Rank, cell: { depth: number; col: number }) => {
    placed.push({ rank, ...cell });
    free = free.filter((other) => other !== cell);
  };

  const lastDepth = rows.length - 1;
  const backRow = free.filter((cell) => cell.depth === lastDepth);
  const flag = backRow[randomInt(rng, backRow.length)];
  place('flag', flag);

  const isNextToFlag = (cell: { depth: number; col: number }) =>
    Math.abs(cell.depth - flag.depth) + Math.abs(cell.col - flag.col) === 1;
  const guards = shuffle(free.filter(isNextToFlag), rng);
  // As Bombas restantes ficam fora da linha de frente para não travar a saída.
  const decoys = shuffle(free.filter((cell) => cell.depth > 0 && !isNextToFlag(cell)), rng);
  [...guards, ...decoys].slice(0, army.bomb).forEach((cell) => place('bomb', cell));

  const others = (Object.keys(army) as Rank[])
    .filter((rank) => rank !== 'flag' && rank !== 'bomb')
    .flatMap((rank) => Array.from({ length: army[rank] }, () => rank))
    .map((rank) => ({ rank, weight: (PREFERRED_DEPTH[rank] ?? 0.5) + (rng() - 0.5) * DEPTH_NOISE }))
    .sort((a, b) => a.weight - b.weight);
  const cells = shuffle(free, rng).sort((a, b) => a.depth - b.depth);
  others.forEach(({ rank }, index) => place(rank, cells[index]));

  return placed.map(({ rank, depth, col }) => {
    const pos: Pos = { row: rows[depth], col };
    return { id: randomId(rng), owner, rank, pos, revealed: false };
  });
}
