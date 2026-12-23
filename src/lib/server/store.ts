import type { GameState } from '@/lib/game';
import type { SupabaseConfig } from './config';

export interface RoomRow {
  code: string;
  version: number;
  game: GameState;
  /** Hash do segredo de cada jogador; `red_token` vazio é vaga aberta. */
  blue_token: string;
  red_token: string | null;
}

export type RoomChanges = Partial<Pick<RoomRow, 'game' | 'red_token'>>;

export interface RoomStore {
  /** Retorna `false` se o código já estiver em uso. */
  insert(room: RoomRow): Promise<boolean>;
  find(code: string): Promise<RoomRow | null>;
  /** Grava só se a versão ainda for a esperada; `false` indica conflito. */
  update(code: string, version: number, changes: RoomChanges): Promise<boolean>;
  removeOlderThan(date: Date): Promise<void>;
  /** Avisa os navegadores que a sala mudou. Nunca envia o conteúdo. */
  notify(code: string, version: number): Promise<void>;
}

const REQUEST_TIMEOUT_MS = 8000;

export function createSupabaseStore({ url, secretKey }: SupabaseConfig): RoomStore {
  const request = (path: string, init: RequestInit & { headers?: Record<string, string> } = {}) =>
    fetch(url + path, {
      ...init,
      cache: 'no-store',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: {
        apikey: secretKey,
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/json',
        ...init.headers,
      },
    });
  const ensureOk = async (response: Response): Promise<Response> => {
    if (!response.ok) throw new Error(`Supabase respondeu ${response.status}: ${await response.text()}`);
    return response;
  };
  const table = '/rest/v1/rooms';

  return {
    async insert(room) {
      const response = await request(table, {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify(room),
      });
      if (response.status === 409) return false;
      await ensureOk(response);
      return true;
    },

    async find(code) {
      const query = `?code=eq.${code}&select=code,version,game,blue_token,red_token`;
      const rows = (await (await ensureOk(await request(table + query))).json()) as RoomRow[];
      return rows[0] ?? null;
    },

    async update(code, version, changes) {
      const response = await request(`${table}?code=eq.${code}&version=eq.${version}&select=version`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ ...changes, version: version + 1, updated_at: new Date().toISOString() }),
      });
      const rows = (await (await ensureOk(response)).json()) as unknown[];
      return rows.length === 1;
    },

    async removeOlderThan(date) {
      await ensureOk(
        await request(`${table}?updated_at=lt.${date.toISOString()}`, {
          method: 'DELETE',
          headers: { Prefer: 'return=minimal' },
        }),
      );
    },

    async notify(code, version) {
      await ensureOk(
        await request('/realtime/v1/api/broadcast', {
          method: 'POST',
          body: JSON.stringify({
            messages: [{ topic: `sala:${code}`, event: 'mudou', payload: { version }, private: false }],
          }),
        }),
      );
    },
  };
}
