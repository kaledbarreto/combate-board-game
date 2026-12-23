import { applyAction, createGame, opponentOf, viewFor } from '@/lib/game';
import type { GameState, ModeId, Player } from '@/lib/game';
import { createRoomCode } from './room-code';
import type { RoomClient, RoomSnapshot, SendResult } from './types';

/**
 * Sala de teste: o estado completo fica no localStorage e as abas do mesmo
 * navegador se avisam pelo evento `storage`. A interface só recebe a visão de
 * cada lado, mas quem abrir as ferramentas do navegador vê tudo. Serve para
 * testar sozinho, não para jogar contra alguém.
 */
interface LocalRoom {
  updatedAt: number;
  joined: Record<Player, boolean>;
  game: GameState;
}

const PREFIX = 'combate:sala:v1:';
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

const keyOf = (code: string): string => PREFIX + code;

function read(code: string): LocalRoom | null {
  const raw = localStorage.getItem(keyOf(code));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as LocalRoom;
  } catch {
    return null;
  }
}

const write = (code: string, room: LocalRoom): void =>
  localStorage.setItem(keyOf(code), JSON.stringify({ ...room, updatedAt: Date.now() }));

/** Evita que duas abas gravem ao mesmo tempo. Web Locks exige HTTPS ou localhost. */
async function exclusive<T>(code: string, task: () => T): Promise<T> {
  if (!navigator.locks) return task();
  return await navigator.locks.request(keyOf(code), task);
}

function removeOldRooms(): void {
  const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i));
  for (const key of keys) {
    if (!key?.startsWith(PREFIX)) continue;
    const room = read(key.slice(PREFIX.length));
    if (!room || Date.now() - room.updatedAt > MAX_AGE_MS) localStorage.removeItem(key);
  }
}

export function createLocalRoom(mode: ModeId): string {
  removeOldRooms();
  let code = createRoomCode();
  while (read(code)) code = createRoomCode();
  write(code, { updatedAt: 0, joined: { blue: false, red: false }, game: createGame(mode) });
  return code;
}

export const localRoomPath = (code: string, side: Player): string =>
  `/sala/${code}?teste=${side === 'blue' ? 'azul' : 'vermelho'}`;

export function parseLocalSide(value: string | string[] | undefined): Player | null {
  if (value === 'azul') return 'blue';
  if (value === 'vermelho') return 'red';
  return null;
}

export function connectLocalRoom(code: string, side: Player): RoomClient {
  const listeners = new Set<(snapshot: RoomSnapshot) => void>();

  const snapshot = (): RoomSnapshot => {
    const room = read(code);
    if (!room) return { status: 'missing' };
    return {
      status: 'ready',
      view: viewFor(room.game, side),
      opponentJoined: room.joined[opponentOf(side)],
      connected: true,
    };
  };
  const emit = () => {
    const current = snapshot();
    listeners.forEach((listener) => listener(current));
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === keyOf(code)) emit();
  };
  // Celulares congelam abas em segundo plano: relê o estado ao voltar.
  const onVisible = () => {
    if (document.visibilityState === 'visible') emit();
  };

  return {
    subscribe(listener) {
      if (listeners.size === 0) {
        window.addEventListener('storage', onStorage);
        document.addEventListener('visibilitychange', onVisible);
      }
      listeners.add(listener);
      listener(snapshot());
      void exclusive(code, () => {
        const room = read(code);
        if (room && !room.joined[side]) {
          write(code, { ...room, joined: { ...room.joined, [side]: true } });
        }
      });
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          window.removeEventListener('storage', onStorage);
          document.removeEventListener('visibilitychange', onVisible);
        }
      };
    },

    async send(action): Promise<SendResult> {
      const result = await exclusive(code, (): SendResult => {
        const room = read(code);
        if (!room) return { ok: false, error: 'Essa sala não existe mais neste navegador.' };
        const applied = applyAction(room.game, side, action);
        if (!applied.ok) return applied;
        write(code, { ...room, game: applied.state });
        return { ok: true };
      });
      emit();
      return result;
    },
  };
}
