import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Novelinha AI Studio', template: '%s · Novelinha AI Studio' },
  description:
    'Crie novelinhas de desenho animado com inteligência artificial: histórias, personagens, roteiros, cenas, vozes e conteúdo viral para TikTok, Reels e Shorts.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#2e1065',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
