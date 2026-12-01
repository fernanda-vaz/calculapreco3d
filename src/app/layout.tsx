import type { Metadata } from 'next';
import { Geist, Geist_Mono, Sora } from 'next/font/google';
import type { ReactNode } from 'react';
import { FeedbackButton } from '@/features/feedback/FeedbackButton';
import { FeedbackForm } from '@/features/feedback/FeedbackForm';
import { StorageNotice } from '@/components/layout/StorageNotice';
import { StoreHydrator } from '@/components/layout/StoreHydrator';
import { TabBar } from '@/components/ui/TabBar';
import '@/styles/globals.css';

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' });
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' });
// Display font, used only in page titles.
const sora = Sora({ subsets: ['latin'], variable: '--font-display' });

export const metadata: Metadata = {
  title: { default: 'Calcula preço 3D', template: '%s · Calcula preço 3D' },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${geist.variable} ${geistMono.variable} ${sora.variable}`}>
      <body>
        <div className="ambient-background" aria-hidden="true">
          <span className="ambient-blob ambient-blob-purple" />
          <span className="ambient-blob ambient-blob-cyan" />
          <span className="ambient-blob ambient-blob-magenta" />
        </div>
        {/* Keyboard order: skip link, navigation, then the page. The TabBar is fixed, so its place here is not visual. */}
        <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
        <TabBar />
        <div id="conteudo" tabIndex={-1}>
          <FeedbackButton />
          {children}
          <FeedbackForm />
        </div>
        <StoreHydrator />
        <StorageNotice />
      </body>
    </html>
  );
}
