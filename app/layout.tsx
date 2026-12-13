import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, DM_Sans, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

const cormorantGaramond = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'THE SLITHERING WARD',
  description:
    'THE SLITHERING WARD — A procedural 3D first-person found-footage horror game set inside an abandoned liminal hospital.',
  openGraph: {
    title: 'THE SLITHERING WARD',
    description:
      'THE SLITHERING WARD — Stay quiet. Don’t look down. Escape the abandoned hospital wing.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'THE SLITHERING WARD',
    description:
      'THE SLITHERING WARD — Stay quiet. Don’t look down. Escape the abandoned hospital wing.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${cormorantGaramond.variable} ${dmSans.variable} ${ibmPlexMono.variable} dark`}
    >
      <body
        suppressHydrationWarning
        className="bg-[#0b0a06] text-[#ece5c8] font-sans antialiased overflow-hidden select-none"
      >
        {children}
      </body>
    </html>
  );
}
