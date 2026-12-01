import type { Metadata } from 'next';
import { ChannelsScreen } from '@/features/channels/ChannelsScreen';

export const metadata: Metadata = {
  title: 'Canais',
};

export default function Page() {
  return <ChannelsScreen />;
}
