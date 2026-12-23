import type { Rng } from './types';

export const cryptoRng: Rng = () => {
  const buffer = new Uint32Array(1);
  crypto.getRandomValues(buffer);
  return buffer[0] / 2 ** 32;
};

export const randomInt = (rng: Rng, max: number): number => Math.floor(rng() * max);

export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(rng, i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function randomString(alphabet: string, length: number, rng: Rng): string {
  return Array.from({ length }, () => alphabet[randomInt(rng, alphabet.length)]).join('');
}

/** Ids opacos: nunca dão pista sobre a patente da peça. */
export const randomId = (rng: Rng): string =>
  randomString('abcdefghijklmnopqrstuvwxyz0123456789', 10, rng);
