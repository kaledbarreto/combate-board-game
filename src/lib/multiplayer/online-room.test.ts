import { afterEach, expect, it, vi } from 'vitest';
import { connectOnlineRoom } from './online-room';
import type { RoomSnapshot } from './types';

const realtime = vi.hoisted(() => ({ connected: undefined as undefined | ((status: string) => void) }));
vi.mock('@supabase/realtime-js', () => ({
  RealtimeClient: class {
    channel() {
      return this;
    }
    on() {
      return this;
    }
    subscribe(callback: (status: string) => void) {
      realtime.connected = callback;
    }
    disconnect() {}
  },
}));

afterEach(() => vi.unstubAllGlobals());

it('pede para entrar uma única vez, mesmo se o Realtime conectar durante a entrada', async () => {
  let joins = 0;
  const respond = (body: unknown) => Promise.resolve(Response.json(body));
  vi.stubGlobal('document', { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} });
  vi.stubGlobal('window', { addEventListener() {}, removeEventListener() {} });
  vi.stubGlobal('fetch', async (path: string) => {
    await new Promise((resolve) => setTimeout(resolve, 80));
    if (path.endsWith('/entrar')) {
      joins++;
      return respond(joins === 1 ? { status: 'ready', version: 2, view: {}, opponentJoined: true } : { status: 'full' });
    }
    return respond(joins === 0 ? { status: 'open' } : { status: 'ready', version: 2, view: {}, opponentJoined: true });
  });

  const seen: RoomSnapshot['status'][] = [];
  const stop = connectOnlineRoom('ABCD', { url: 'http://x', publishableKey: 'k' }).subscribe((s) => seen.push(s.status));
  await vi.waitFor(() => expect(realtime.connected).toBeDefined(), { interval: 1 });
  realtime.connected?.('SUBSCRIBED');
  await new Promise((resolve) => setTimeout(resolve, 500));
  stop();

  expect(joins).toBe(1);
  expect(seen).toEqual(['ready']);
});
