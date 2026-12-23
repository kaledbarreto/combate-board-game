import { json, parseCode, readJson, readToken, withStore } from '@/lib/server/http';
import { parseAction } from '@/lib/server/parse';
import { act } from '@/lib/server/rooms';

export async function POST(request: Request, { params }: { params: Promise<{ codigo: string }> }) {
  const code = parseCode((await params).codigo);
  const action = parseAction(await readJson(request));
  if (!code || !action) return json({ error: 'Jogada em formato inválido.' }, 400);
  return withStore(async (store) => {
    const result = await act(store, code, await readToken(code), action);
    return result.ok ? json(result.response) : json({ error: result.error }, result.status);
  });
}
