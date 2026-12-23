import { cookies } from 'next/headers';
import { normalizeRoomCode } from '@/lib/multiplayer/room-code';
import { supabaseConfig } from './config';
import { createSupabaseStore } from './store';
import type { RoomStore } from './store';

const COOKIE_MAX_AGE_S = 48 * 60 * 60;

const cookieName = (code: string): string => `combate_${code}`;

export const json = (body: unknown, status = 200): Response =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export const readToken = async (code: string): Promise<string | undefined> =>
  (await cookies()).get(cookieName(code))?.value;

/** O segredo do jogador fica em cookie httpOnly, fora do alcance do JavaScript. */
export async function saveToken(request: Request, code: string, token: string): Promise<void> {
  (await cookies()).set(cookieName(code), token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: new URL(request.url).protocol === 'https:',
    path: '/',
    maxAge: COOKIE_MAX_AGE_S,
  });
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export const parseCode = (value: string): string | null => {
  const code = normalizeRoomCode(value);
  return code.length === 4 ? code : null;
};

/** Entrega o banco à rota e transforma falhas em resposta de erro. */
export async function withStore(handler: (store: RoomStore) => Promise<Response>): Promise<Response> {
  const config = supabaseConfig();
  if (!config) return json({ error: 'As salas online ainda não foram configuradas.' }, 503);
  try {
    return await handler(createSupabaseStore(config));
  } catch (error) {
    console.error(error);
    return json({ error: 'O servidor não respondeu. Tente de novo.' }, 502);
  }
}
