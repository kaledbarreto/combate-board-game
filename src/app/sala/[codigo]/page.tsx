import type { Metadata } from 'next';
import { RoomNotice } from '@/components/room/RoomNotice';
import { RoomScreen } from '@/components/room/RoomScreen';
import { parseLocalSide } from '@/lib/multiplayer/local-room';
import { normalizeRoomCode } from '@/lib/multiplayer/room-code';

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
  if (!side) {
    return (
      <RoomNotice title="Salas online ainda não estão disponíveis">
        Por enquanto dá para jogar no modo de teste, com duas abas neste navegador.
      </RoomNotice>
    );
  }
  return <RoomScreen code={code} side={side} />;
}
