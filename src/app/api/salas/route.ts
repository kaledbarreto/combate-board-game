import { json, readJson, saveToken, withStore } from '@/lib/server/http';
import { parseMode } from '@/lib/server/parse';
import { createRoom } from '@/lib/server/rooms';

export async function POST(request: Request) {
  const body = await readJson(request);
  const mode = parseMode(typeof body === 'object' && body !== null && 'mode' in body ? body.mode : null);
  if (!mode) return json({ error: 'Modo de jogo inválido.' }, 400);
  return withStore(async (store) => {
    const { code, token } = await createRoom(store, mode);
    await saveToken(request, code, token);
    return json({ code }, 201);
  });
}
