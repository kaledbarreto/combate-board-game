import type { GameAction, PlayerView } from '@/lib/game';

export type RoomSnapshot =
  | { status: 'missing' }
  | { status: 'full' }
  /** Não foi possível falar com o servidor nem uma vez. */
  | { status: 'unavailable'; error: string }
  | { status: 'ready'; view: PlayerView; opponentJoined: boolean; connected: boolean };

export type SendResult = { ok: true } | { ok: false; error: string };

/** Contrato entre a interface e o transporte: duas abas ou sala online. */
export interface RoomClient {
  subscribe(listener: (snapshot: RoomSnapshot) => void): () => void;
  send(action: GameAction): Promise<SendResult>;
}
