import type { Metadata } from 'next';
import Link from 'next/link';
import { PageShell } from '@/components/layout/PageShell';

export const metadata: Metadata = {
  title: 'Página não encontrada',
};

export default function NotFound() {
  return (
    <PageShell title="Página não encontrada">
      <p role="status">
        Este endereço não existe no Calcula preço 3D. <Link className="text-link" href="/">Voltar para a calculadora</Link>
      </p>
    </PageShell>
  );
}
