'use client';

import { useMemo } from 'react';
import { connectOnlineRoom, onlineRoomPath } from '@/lib/multiplayer/online-room';
import { RoomScreen } from './RoomScreen';

interface Props {
  code: string;
  realtimeUrl: string;
  publishableKey: string;
}

export function OnlineRoom({ code, realtimeUrl, publishableKey }: Props) {
  const client = useMemo(
    () => connectOnlineRoom(code, { url: realtimeUrl, publishableKey }),
    [code, realtimeUrl, publishableKey],
  );
  return <RoomScreen code={code} client={client} invitePath={onlineRoomPath(code)} isLocal={false} />;
}
