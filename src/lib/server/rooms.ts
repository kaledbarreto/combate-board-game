import { createHash, randomBytes } from 'node:crypto';
import { applyAction, createGame, viewFor } from '@/lib/game';
import type { GameAction, ModeId, Player } from '@/lib/game';
import type { RoomResponse } from '@/lib/multiplayer/protocol';
import { createRoomCode } from '@/lib/multiplayer/room-code';
import type { RoomRow, RoomStore } from './store';

const MAX_AGE_MS = 48 * 60 * 60 * 1000;
const MAX_ATTEMPTS = 5;

const newToken = (): string => randomBytes(24).toString('base64url');
const hash = (token: string): string => createHash('sha256').update(token).digest('hex');

function sideOf(room: RoomRow, token: string | undefined): Player | null {
  if (!token) return null;
  const hashed = hash(token);
  if (hashed === room.blue_token) return 'blue';
  if (hashed === room.red_token) return 'red';
  return null;
}

const respond = (room: RoomRow, side: Player): RoomResponse => ({
  status: 'ready',
  version: room.version,
  view: viewFor(room.game, side),
  opponentJoined: room.red_token !== null,
});

/** O aviso é só um atalho: se falhar, os navegadores consultam a sala sozinhos. */
async function notify(store: RoomStore, code: string, version: number): Promise<void> {
  try {
    await store.notify(code, version);
  } catch (error) {
    console.error('Falha ao avisar a sala', error);
  }
}

export async function createRoom(store: RoomStore, mode: ModeId): Promise<{ code: string; token: string }> {
  try {
    await store.removeOlderThan(new Date(Date.now() - MAX_AGE_MS));
  } catch (error) {
    console.error('Falha ao limpar salas antigas', error);
  }
  const token = newToken();
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const code = createRoomCode();
    const room: RoomRow = { code, version: 1, game: createGame(mode), blue_token: hash(token), red_token: null };
    if (await store.insert(room)) return { code, token };
  }
  throw new Error('Não foi possível gerar um código de sala livre.');
}

export async function getRoom(store: RoomStore, code: string, token?: string): Promise<RoomResponse> {
  const room = await store.find(code);
  if (!room) return { status: 'missing' };
  const side = sideOf(room, token);
  if (side) return respond(room, side);
  return { status: room.red_token === null ? 'open' : 'full' };
}

/** Ocupa a vaga do Vermelho. Quem já está na sala apenas volta para ela. */
export async function joinRoom(
  store: RoomStore,
  code: string,
  currentToken?: string,
): Promise<{ response: RoomResponse; token?: string }> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const room = await store.find(code);
    if (!room) return { response: { status: 'missing' } };
    const side = sideOf(room, currentToken);
    if (side) return { response: respond(room, side) };
    if (room.red_token !== null) return { response: { status: 'full' } };

    const token = newToken();
    const changes = { red_token: hash(token) };
    if (await store.update(code, room.version, changes)) {
      const next: RoomRow = { ...room, ...changes, version: room.version + 1 };
      await notify(store, code, next.version);
      return { response: respond(next, 'red'), token };
    }
  }
  throw new Error('Sala ocupada demais; tente de novo.');
}

export type ActResult =
  | { ok: true; response: RoomResponse }
  | { ok: false; status: 403 | 404 | 409; error: string };

export async function act(
  store: RoomStore,
  code: string,
  token: string | undefined,
  action: GameAction,
): Promise<ActResult> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const room = await store.find(code);
    if (!room) return { ok: false, status: 404, error: 'Essa sala não existe mais.' };
    const side = sideOf(room, token);
    if (!side) return { ok: false, status: 403, error: 'Você não está nesta sala.' };

    const applied = applyAction(room.game, side, action);
    if (!applied.ok) return { ok: false, status: 409, error: applied.error };
    // Se o outro jogador gravou no meio do caminho, refaz sobre o estado novo.
    if (await store.update(code, room.version, { game: applied.state })) {
      const next: RoomRow = { ...room, game: applied.state, version: room.version + 1 };
      await notify(store, code, next.version);
      return { ok: true, response: respond(next, side) };
    }
  }
  throw new Error('Sala ocupada demais; tente de novo.');
}
