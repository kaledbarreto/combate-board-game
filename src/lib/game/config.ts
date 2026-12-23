import type { ModeId, Player, Pos, Rank } from './types';

export interface RankInfo {
  name: string;
  /** O que aparece impresso na peça. */
  label: string;
  /** Força em combate; `null` para peças que nunca atacam. */
  power: number | null;
  description: string;
}

export const RANKS: Record<Rank, RankInfo> = {
  marshal: { name: 'Marechal', label: '10', power: 10, description: 'A peça mais forte. Só teme o ataque do Espião e as Bombas.' },
  general: { name: 'General', label: '9', power: 9, description: 'Perde apenas para o Marechal e as Bombas.' },
  colonel: { name: 'Coronel', label: '8', power: 8, description: 'Força de ataque de alto escalão.' },
  major: { name: 'Major', label: '7', power: 7, description: 'Bom para abrir caminho e testar defesas.' },
  captain: { name: 'Capitão', label: '6', power: 6, description: 'Equilíbrio entre força e quantidade.' },
  lieutenant: { name: 'Tenente', label: '5', power: 5, description: 'Útil para pressionar peças médias.' },
  sergeant: { name: 'Sargento', label: '4', power: 4, description: 'Vence Sapadores, Batedores e Espiões.' },
  miner: { name: 'Sapador', label: '3', power: 3, description: 'O único que desarma Bombas.' },
  scout: { name: 'Batedor', label: '2', power: 2, description: 'Anda quantas casas livres quiser em linha reta.' },
  spy: { name: 'Espião', label: 'S', power: 1, description: 'Vence o Marechal, mas somente se atacar.' },
  bomb: { name: 'Bomba', label: 'B', power: null, description: 'Fixa. Elimina qualquer atacante, exceto o Sapador.' },
  flag: { name: 'Bandeira', label: 'F', power: null, description: 'Fixa. Quem a captura vence a partida.' },
};

/** Da mais forte para a mais fraca, com as peças fixas no fim. */
export const RANK_ORDER = Object.keys(RANKS) as Rank[];

export interface ModeConfig {
  name: string;
  size: number;
  homeRows: number;
  army: Record<Rank, number>;
  lakes: Pos[];
}

export const MODES: Record<ModeId, ModeConfig> = {
  classic: {
    name: 'Clássico',
    size: 10,
    homeRows: 4,
    army: {
      marshal: 1, general: 1, colonel: 2, major: 3, captain: 4, lieutenant: 4,
      sergeant: 4, miner: 5, scout: 8, spy: 1, bomb: 6, flag: 1,
    },
    lakes: [4, 5].flatMap((row) => [2, 3, 6, 7].map((col) => ({ row, col }))),
  },
  quick: {
    name: 'Rápido',
    size: 6,
    homeRows: 2,
    army: {
      marshal: 1, general: 1, colonel: 0, major: 1, captain: 1, lieutenant: 0,
      sergeant: 0, miner: 2, scout: 2, spy: 1, bomb: 2, flag: 1,
    },
    lakes: [2, 3].flatMap((row) => [1, 4].map((col) => ({ row, col }))),
  },
};

export const armySize = (mode: ModeId): number =>
  Object.values(MODES[mode].army).reduce((sum, count) => sum + count, 0);

export const opponentOf = (player: Player): Player => (player === 'blue' ? 'red' : 'blue');

export const samePos = (a: Pos, b: Pos): boolean => a.row === b.row && a.col === b.col;

export const isLake = (mode: ModeId, pos: Pos): boolean =>
  MODES[mode].lakes.some((lake) => samePos(lake, pos));

export const isInside = (mode: ModeId, { row, col }: Pos): boolean => {
  const { size } = MODES[mode];
  return row >= 0 && row < size && col >= 0 && col < size;
};

/**
 * Fileiras iniciais do jogador, da linha de frente para a retaguarda.
 * O Azul ocupa a parte de baixo do tabuleiro e o Vermelho, a de cima.
 */
export const homeRowsOf = (mode: ModeId, player: Player): number[] => {
  const { size, homeRows } = MODES[mode];
  return Array.from({ length: homeRows }, (_, depth) =>
    player === 'blue' ? size - homeRows + depth : homeRows - 1 - depth,
  );
};
