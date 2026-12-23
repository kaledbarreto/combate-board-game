export interface SupabaseConfig {
  url: string;
  publishableKey: string;
  secretKey: string;
}

/**
 * Lê as chaves do ambiente. Aceita os nomes atuais do Supabase e os antigos
 * (`anon` e `service_role`). Retorna `null` se faltar alguma.
 */
export function supabaseConfig(): SupabaseConfig | null {
  const { env } = process;
  const url = env.SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey =
    env.SUPABASE_PUBLISHABLE_KEY ??
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    env.SUPABASE_ANON_KEY ??
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const secretKey = env.SUPABASE_SECRET_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !publishableKey || !secretKey) return null;
  return { url: url.trim().replace(/\/+$/, ''), publishableKey: publishableKey.trim(), secretKey: secretKey.trim() };
}
