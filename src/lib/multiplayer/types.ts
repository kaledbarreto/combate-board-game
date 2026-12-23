import type { GameAction, PlayerView } from '@/lib/game';

export type RoomSnapshot =
  | { status: 'missing' }
  | { status: 'ready'; view: PlayerView; opponentJoined: boolean };

export type SendResult = { ok: true } | { ok: false; error: string };

/**
 * Contrato entre a interface e o transporte. O modo de teste usa o navegador;
 * as salas online terão uma implementação que conversa com o servidor.
 */
export interface RoomClient {
  subscribe(listener: (snapshot: RoomSnapshot) => void): () => void;
  send(action: GameAction): Promise<SendResult>;
}
