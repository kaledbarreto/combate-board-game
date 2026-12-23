import { cryptoRng, randomString } from '@/lib/game/random';

/** Sem I e O, que se confundem com 1 e 0. */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

export const createRoomCode = (): string => randomString(ALPHABET, 4, cryptoRng);

export const normalizeRoomCode = (value: string): string =>
  value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
