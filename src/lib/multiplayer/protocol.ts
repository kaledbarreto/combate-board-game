import type { PlayerView } from '@/lib/game';

/** Resposta das rotas de sala. */
export type RoomResponse =
  | { status: 'missing' }
  /** Há vaga e quem pergunta ainda não entrou. */
  | { status: 'open' }
  | { status: 'full' }
  | { status: 'ready'; version: number; view: PlayerView; opponentJoined: boolean };

/** Dados públicos para o navegador ouvir os avisos do Supabase. */
export interface RealtimeConfig {
  url: string;
  publishableKey: string;
}
