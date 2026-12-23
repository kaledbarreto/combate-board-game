import type { Metadata } from 'next';
import { LocalRoom } from '@/components/room/LocalRoom';
import { OnlineRoom } from '@/components/room/OnlineRoom';
import { RoomNotice } from '@/components/room/RoomNotice';
import { parseLocalSide } from '@/lib/multiplayer/local-room';
import { normalizeRoomCode } from '@/lib/multiplayer/room-code';
import { supabaseConfig } from '@/lib/server/config';

interface Props {
  params: Promise<{ codigo: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Sala ${normalizeRoomCode((await params).codigo)} | Combate` };
}

export default async function Page({ params, searchParams }: Props) {
  const code = normalizeRoomCode((await params).codigo);
  const side = parseLocalSide((await searchParams).teste);
  if (side) return <LocalRoom code={code} side={side} />;

  const config = supabaseConfig();
  if (!config) {
    return (
      <RoomNotice title="As salas online ainda não foram configuradas">
        Por enquanto dá para jogar no modo de teste, com duas abas neste navegador.
      </RoomNotice>
    );
  }
  // Só a chave pública vai para o navegador.
  return <OnlineRoom code={code} realtimeUrl={config.url} publishableKey={config.publishableKey} />;
}
