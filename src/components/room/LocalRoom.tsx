'use client';

import { useMemo } from 'react';
import { opponentOf } from '@/lib/game';
import type { Player } from '@/lib/game';
import { connectLocalRoom, localRoomPath } from '@/lib/multiplayer/local-room';
import { RoomScreen } from './RoomScreen';

export function LocalRoom({ code, side }: { code: string; side: Player }) {
  const client = useMemo(() => connectLocalRoom(code, side), [code, side]);
  return <RoomScreen code={code} client={client} invitePath={localRoomPath(code, opponentOf(side))} isLocal />;
}
