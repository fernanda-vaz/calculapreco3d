import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import type { ReactNode } from 'react';
import { FeedbackButton } from '../components/feedback/FeedbackButton';
import { FeedbackForm } from '../components/feedback/FeedbackForm';
import { StorageNotice } from '../components/ui/StorageNotice';
import { TabBar } from '../components/ui/TabBar';
import '../styles/globals.css';

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' });
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' });

export const metadata: Metadata = {
  title: 'Calcula preço 3D',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${geist.variable} ${geistMono.variable}`}>
      <body>
        <div className="ambient-background" aria-hidden="true">
          <span className="ambient-blob ambient-blob-purple" />
          <span className="ambient-blob ambient-blob-cyan" />
          <span className="ambient-blob ambient-blob-magenta" />
        </div>
        <FeedbackButton />
        {children}
        <FeedbackForm />
        <TabBar />
        <StorageNotice />
      </body>
    </html>
  );
}
