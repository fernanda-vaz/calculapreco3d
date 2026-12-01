import type { Metadata } from 'next';
import { SettingsScreen } from '@/features/settings/SettingsScreen';

export const metadata: Metadata = {
  title: 'Parâmetros',
};

export default function Page() {
  return <SettingsScreen />;
}
