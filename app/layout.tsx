import type { Metadata } from 'next';
import { Space_Grotesk, Newsreader, JetBrains_Mono } from 'next/font/google';
import { SolanaProvider } from '@/components/SolanaProvider';
import './globals.css';

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-sans'
});

const newsreader = Newsreader({
  subsets: ['latin'],
  variable: '--font-serif'
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono'
});

export const metadata: Metadata = {
  title: 'SolPulse — Solana Narrative Rotation, Launchpad Survival & Live Chart Embeds',
  description:
    'Turn CoinGecko market data and Solana RPC telemetry into publishable insights: Narrative Rotation Radar, Launchpad Survival Cohorts, Live Chart Embeds for Writers, and Solana Blinks.',
  icons: { icon: '/icon.svg' }
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${newsreader.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#080C14] text-slate-100 antialiased selection:bg-amber-500/30">
        <SolanaProvider>{children}</SolanaProvider>
      </body>
    </html>
  );
}
