-- Cole este arquivo no SQL Editor do Supabase e execute. Pode rodar mais de uma vez.

create table if not exists public.rooms (
  code        text primary key check (code ~ '^[A-Z]{4}$'),
  version     integer not null default 1,
  game        jsonb not null,
  blue_token  text not null,
  red_token   text,
  updated_at  timestamptz not null default now()
);

create index if not exists rooms_updated_at_idx on public.rooms (updated_at);

-- A tabela guarda as patentes dos dois lados. Só o servidor do jogo, com a chave
-- secreta, pode acessá-la: RLS sem nenhuma política bloqueia as chaves públicas.
alter table public.rooms enable row level security;
revoke all on public.rooms from public, anon, authenticated;
grant select, insert, update, delete on public.rooms to service_role;
