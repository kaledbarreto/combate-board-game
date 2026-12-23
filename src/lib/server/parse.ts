import type { GameAction, ModeId, Pos } from '@/lib/game';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isId = (value: unknown): value is string => typeof value === 'string' && value.length <= 32;

const parsePos = (value: unknown): Pos | null =>
  isRecord(value) && Number.isInteger(value.row) && Number.isInteger(value.col)
    ? { row: Number(value.row), col: Number(value.col) }
    : null;

export const parseMode = (value: unknown): ModeId | null =>
  value === 'classic' || value === 'quick' ? value : null;

/** Converte o corpo da requisição em ação, ou `null` se o formato for inválido. */
export function parseAction(value: unknown): GameAction | null {
  if (!isRecord(value)) return null;
  switch (value.type) {
    case 'randomize':
    case 'ready':
    case 'unready':
    case 'rematch':
      return { type: value.type };
    case 'swap':
      return isId(value.a) && isId(value.b) ? { type: 'swap', a: value.a, b: value.b } : null;
    case 'move': {
      const to = parsePos(value.to);
      return isId(value.pieceId) && to ? { type: 'move', pieceId: value.pieceId, to } : null;
    }
    default:
      return null;
  }
}
