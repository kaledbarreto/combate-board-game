import type { Metadata } from 'next';
import { OnlineRoom } from '@/components/room/OnlineRoom';
import { RoomNotice } from '@/components/room/RoomNotice';
import { normalizeRoomCode } from '@/lib/multiplayer/room-code';
import { supabaseConfig } from '@/lib/server/config';

interface Props {
  params: Promise<{ codigo: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Sala ${normalizeRoomCode((await params).codigo)} | Combate` };
}

export default async function Page({ params }: Props) {
  const code = normalizeRoomCode((await params).codigo);
  const config = supabaseConfig();
  if (!config) {
    return (
      <RoomNotice title="As salas online ainda não foram configuradas">
        Falta cadastrar as chaves do Supabase neste site.
      </RoomNotice>
    );
  }
  // Só a chave pública vai para o navegador.
  return <OnlineRoom code={code} realtimeUrl={config.url} publishableKey={config.publishableKey} />;
}
