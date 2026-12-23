import Link from 'next/link';
import type { ReactNode } from 'react';

export function RoomNotice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 p-6">
      <h1 className="font-display text-3xl font-bold text-balance">{title}</h1>
      <p className="text-muted">{children}</p>
      <Link href="/" className="btn btn-primary">Voltar ao início</Link>
    </main>
  );
}
