import { describe, expect, it } from 'vitest';
import { parseAction } from './parse';
import { act, createRoom, getRoom, joinRoom } from './rooms';
import type { RoomRow, RoomStore } from './store';

function memoryStore(): RoomStore & { rows: Map<string, RoomRow>; conflicts: number } {
  const rows = new Map<string, RoomRow>();
  return {
    rows,
    conflicts: 0,
    async insert(room) {
      if (rows.has(room.code)) return false;
      rows.set(room.code, structuredClone(room));
      return true;
    },
    async find(code) {
      return structuredClone(rows.get(code) ?? null);
    },
    async update(code, version, changes) {
      if (this.conflicts > 0) {
        this.conflicts--;
        return false;
      }
      const room = rows.get(code);
      if (!room || room.version !== version) return false;
      rows.set(code, structuredClone({ ...room, ...changes, version: version + 1 }));
      return true;
    },
    async removeOlderThan() {},
    async notify() {
      throw new Error('Realtime fora do ar');
    },
  };
}

describe('salas no servidor', () => {
  it('entrada: uma vaga só, reentrada pelo mesmo token e recusa de terceiros', async () => {
    const store = memoryStore();
    const { code, token } = await createRoom(store, 'quick');
    expect(await getRoom(store, code)).toEqual({ status: 'open' });
    expect(await getRoom(store, code, token)).toMatchObject({ status: 'ready', opponentJoined: false, view: { you: 'blue' } });

    const attempts = await Promise.all([joinRoom(store, code), joinRoom(store, code)]);
    expect(attempts.map((a) => a.response.status).sort()).toEqual(['full', 'ready']);
    const red = attempts.find((a) => a.token)!.token!;
    expect((await joinRoom(store, code, red)).response).toMatchObject({ status: 'ready', view: { you: 'red' } });
    expect(await getRoom(store, code, 'outro')).toEqual({ status: 'full' });
    expect(await getRoom(store, 'ZZZZ')).toEqual({ status: 'missing' });
    // Os segredos nunca são gravados em claro.
    expect(JSON.stringify(store.rows.get(code))).not.toContain(token);
  });

  it('ações: exige estar na sala, sobrevive a conflito e não perde o "pronto" simultâneo', async () => {
    const store = memoryStore();
    const { code, token: blue } = await createRoom(store, 'quick');
    const { token: red } = await joinRoom(store, code);
    expect(await act(store, code, 'outro', { type: 'ready' })).toMatchObject({ ok: false, status: 403 });
    expect(await act(store, code, undefined, { type: 'ready' })).toMatchObject({ ok: false, status: 403 });

    store.conflicts = 1;
    await Promise.all([act(store, code, blue, { type: 'ready' }), act(store, code, red, { type: 'ready' })]);
    const { game } = store.rows.get(code)!;
    expect(game.phase).toBe('playing');

    const waiting = game.turn === 'blue' ? red : blue;
    const enemy = game.pieces.find((piece) => piece.owner === game.turn)!;
    expect(await act(store, code, waiting, { type: 'move', pieceId: enemy.id, to: enemy.pos })).toMatchObject({ ok: false, status: 409 });

    const response = await getRoom(store, code, blue);
    if (response.status !== 'ready') throw new Error('sala deveria estar pronta');
    for (const piece of response.view.pieces.filter((p) => p.owner === 'red')) {
      expect(Object.keys(piece).sort()).toEqual(['hidden', 'id', 'owner', 'pos']);
    }
  });

  it('recusa ações malformadas', () => {
    for (const bad of [null, 'x', {}, { type: 'win' }, { type: 'swap', a: 1, b: 2 }, { type: 'move', pieceId: 'a', to: { row: '1', col: 0 } }, { type: 'move', pieceId: 'a' }]) {
      expect(parseAction(bad)).toBeNull();
    }
    expect(parseAction({ type: 'move', pieceId: 'a', to: { row: 1, col: 2, x: 9 }, y: 1 })).toEqual({ type: 'move', pieceId: 'a', to: { row: 1, col: 2 } });
  });
});
