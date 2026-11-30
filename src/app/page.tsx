import Link from 'next/link';
import { GlassCard } from '../components/ui/GlassCard';

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-lg px-[var(--space-4)] pt-[var(--space-7)]">
      <GlassCard variant="strong">
        <h1 className="text-[length:var(--font-size-headline)] leading-[var(--line-height-headline)] font-semibold">
          Calcula preço 3D
        </h1>
        <Link
          href="/styleguide"
          className="mt-[var(--space-4)] inline-flex min-h-11 items-center rounded-[var(--radius-full)] bg-[var(--text-primary)] px-[var(--space-4)] font-semibold text-[var(--bg-base)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          Abrir guia de estilos
        </Link>
      </GlassCard>
    </main>
  );
}
