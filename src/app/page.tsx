import { connection } from 'next/server';
import { Home } from '@/components/home/Home';
import { supabaseConfig } from '@/lib/server/config';

export default async function Page() {
  // Lê as variáveis de ambiente a cada acesso, e não durante o build.
  await connection();
  return <Home onlineAvailable={supabaseConfig() !== null} />;
}
