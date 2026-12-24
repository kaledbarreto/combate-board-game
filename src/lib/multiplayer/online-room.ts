import type { ModeId } from '@/lib/game';
import type { RealtimeConfig, RoomResponse } from './protocol';
import type { RoomClient, RoomSnapshot } from './types';

/** Com o Realtime ativo a consulta é só garantia; sem ele, é o que sincroniza. */
const POLL_WITH_REALTIME_MS = 15_000;
const POLL_ALONE_MS = 2_500;

const OFFLINE = 'Sem conexão com o servidor. Tente de novo.';

async function call<T>(path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: body === undefined ? 'GET' : 'POST',
      cache: 'no-store',
      ...(body === undefined
        ? {}
        : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    });
  } catch {
    throw new Error(OFFLINE);
  }
  const data = (await response.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!response.ok || !data) throw new Error(data?.error ?? OFFLINE);
  return data;
}

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : OFFLINE);

export const onlineRoomPath = (code: string): string => `/sala/${code}`;

export const createOnlineRoom = async (mode: ModeId): Promise<string> =>
  (await call<{ code: string }>('/api/salas', { mode })).code;

export function connectOnlineRoom(code: string, realtime: RealtimeConfig): RoomClient {
  const base = `/api/salas/${code}`;
  let listener: ((snapshot: RoomSnapshot) => void) | null = null;
  let current: RoomSnapshot | null = null;
  let version = 0;
  let listening = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const emit = (snapshot: RoomSnapshot) => {
    current = snapshot;
    listener?.(snapshot);
  };

  const accept = (response: RoomResponse) => {
    if (response.status === 'open') return;
    if (response.status !== 'ready') {
      emit(response);
      return;
    }
    // Respostas podem chegar fora de ordem: nunca volta para um estado antigo.
    const reconnected = current?.status !== 'ready' || !current.connected;
    if (response.version < version || (response.version === version && !reconnected)) return;
    version = response.version;
    const { view, opponentJoined } = response;
    emit({ status: 'ready', view, opponentJoined, connected: true });
  };

  const fetchRoom = async () => {
    try {
      let response = await call<RoomResponse>(base);
      // Abrir o link do convite já ocupa a vaga livre.
      if (response.status === 'open') response = await call<RoomResponse>(`${base}/entrar`, {});
      accept(response);
    } catch (error) {
      if (current?.status === 'ready') emit({ ...current, connected: false });
      else emit({ status: 'unavailable', error: messageOf(error) });
    }
  };

  /**
   * Uma consulta por vez. Duas entradas simultâneas disputariam a mesma vaga, e
   * o próprio convidado veria "sala cheia". Quem chega no meio pede só mais uma.
   */
  let running: Promise<void> | null = null;
  let runAgain = false;
  const refresh = (): Promise<void> => {
    if (running) {
      runAgain = true;
      return running;
    }
    running = (async () => {
      do {
        runAgain = false;
        await fetchRoom();
      } while (runAgain && listener);
    })().finally(() => {
      running = null;
    });
    return running;
  };

  const loop = async () => {
    clearTimeout(timer);
    if (document.visibilityState === 'visible') await refresh();
    if (!listener) return;
    clearTimeout(timer);
    timer = setTimeout(() => void loop(), listening ? POLL_WITH_REALTIME_MS : POLL_ALONE_MS);
  };
  const wake = () => {
    if (document.visibilityState === 'visible') void loop();
  };

  /** Ouve os avisos de mudança. O aviso traz só a versão; o estado vem da rota. */
  const listen = async (isActive: () => boolean): Promise<(() => void) | undefined> => {
    const { RealtimeClient } = await import('@supabase/realtime-js');
    if (!isActive()) return undefined;
    const socket = new RealtimeClient(`${realtime.url}/realtime/v1`, {
      params: { apikey: realtime.publishableKey },
    });
    socket
      .channel(`sala:${code}`)
      .on('broadcast', { event: 'mudou' }, ({ payload }: { payload?: { version?: number } }) => {
        if ((payload?.version ?? Infinity) > version) void refresh();
      })
      .subscribe((status) => {
        listening = status === 'SUBSCRIBED';
        // Pega o que mudou enquanto a conexão não estava ativa.
        void loop();
      });
    return () => void socket.disconnect();
  };

  return {
    subscribe(next) {
      listener = next;
      let active = true;
      let stopListening: (() => void) | undefined;
      void loop();
      listen(() => active).then(
        (stop) => {
          if (active) stopListening = stop;
          else stop?.();
        },
        (error: unknown) => console.warn('Realtime indisponível; usando consultas periódicas.', error),
      );
      document.addEventListener('visibilitychange', wake);
      window.addEventListener('online', wake);
      return () => {
        active = false;
        listener = null;
        listening = false;
        clearTimeout(timer);
        stopListening?.();
        document.removeEventListener('visibilitychange', wake);
        window.removeEventListener('online', wake);
      };
    },

    async send(action) {
      try {
        accept(await call<RoomResponse>(`${base}/acoes`, action));
        return { ok: true };
      } catch (error) {
        void refresh();
        return { ok: false, error: messageOf(error) };
      }
    },
  };
}
