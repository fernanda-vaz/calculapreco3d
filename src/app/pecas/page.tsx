import type { Metadata } from 'next';
import { PiecesScreen } from '@/features/pieces/PiecesScreen';

export const metadata: Metadata = {
  title: 'Peças',
};

export default function Page() {
  return <PiecesScreen />;
}
