import { json, parseCode, readToken, withStore } from '@/lib/server/http';
import { getRoom } from '@/lib/server/rooms';

export async function GET(_request: Request, { params }: { params: Promise<{ codigo: string }> }) {
  const code = parseCode((await params).codigo);
  if (!code) return json({ status: 'missing' });
  return withStore(async (store) => json(await getRoom(store, code, await readToken(code))));
}
