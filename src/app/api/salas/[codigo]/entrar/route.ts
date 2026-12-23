import { json, parseCode, readToken, saveToken, withStore } from '@/lib/server/http';
import { joinRoom } from '@/lib/server/rooms';

export async function POST(request: Request, { params }: { params: Promise<{ codigo: string }> }) {
  const code = parseCode((await params).codigo);
  if (!code) return json({ status: 'missing' });
  return withStore(async (store) => {
    const { response, token } = await joinRoom(store, code, await readToken(code));
    if (token) await saveToken(request, code, token);
    return json(response);
  });
}
