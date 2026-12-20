import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import type { FC, ReactNode } from 'react';
import { BASE } from '@/lib/paths';
import './globals.css';

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('open-chat-theme');if(!t){t='open-chat-light';}document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`;

const inter = Inter({ subsets: ['latin'] });

const GITHUB = 'https://github.com/hieudoanm/open.chat';

const DESCRIPTION =
  'Open Chat — a clean-room, open-source team chat app. Channels, direct messages, and a fast keyboard-first composer, running entirely in your browser.';

export const metadata: Metadata = {
  metadataBase: new URL('https://hieudoanm.github.io/open.chat/'),
  title: {
    default: 'Open Chat — team chat, clean room',
    template: '%s — Open Chat',
  },
  description: DESCRIPTION,
  keywords: [
    'team chat',
    'slack alternative',
    'open source chat',
    'channels',
    'direct messages',
  ],
  authors: [{ name: 'Hieu Doan', url: 'https://hieudoanm.github.io' }],
  category: 'productivity',
  openGraph: {
    siteName: 'Open Chat',
    type: 'website',
    title: 'Open Chat — team chat, clean room',
    description: DESCRIPTION,
    url: 'https://hieudoanm.github.io/open.chat/',
    images: [`${BASE}/og.png`],
  },
  twitter: { card: 'summary_large_image', images: [`${BASE}/og.png`] },
  icons: {
    icon: [
      { url: `${BASE}/favicon.ico`, sizes: 'any' },
      { url: `${BASE}/favicon.svg`, type: 'image/svg+xml' },
    ],
  },
};

const JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Open Chat',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Any',
  description: DESCRIPTION,
  codeRepository: GITHUB,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
};

const RootLayout: FC<{ children: ReactNode }> = ({ children }) => (
  <html lang="en" data-theme="open-chat-light" suppressHydrationWarning>
    <head>
      <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
    </head>
    <body className={inter.className}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />
      {children}
    </body>
  </html>
);

export default RootLayout;
