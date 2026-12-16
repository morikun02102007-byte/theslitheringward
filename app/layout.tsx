import type { Metadata, Viewport } from 'next';
import { Be_Vietnam_Pro, JetBrains_Mono, Oswald } from 'next/font/google';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

const oswald = Oswald({
  subsets: ['latin', 'vietnamese'],
  weight: ['600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'KHU BỆNH ÁN BỎ HOANG — THE SLITHERING WARD',
  description:
    'KHU BỆNH ÁN BỎ HOANG — Game kinh dị góc nhìn thứ nhất 3D lấy bối cảnh khu bệnh viện bỏ hoang.',
  openGraph: {
    title: 'KHU BỆNH ÁN BỎ HOANG — THE SLITHERING WARD',
    description:
      'KHU BỆNH ÁN BỎ HOANG — Giữ im lặng. Đừng nhìn xuống đất. Thoát khỏi khu bệnh viện bỏ hoang.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'KHU BỆNH ÁN BỎ HOANG — THE SLITHERING WARD',
    description:
      'KHU BỆNH ÁN BỎ HOANG — Giữ im lặng. Đừng nhìn xuống đất. Thoát khỏi khu bệnh viện bỏ hoang.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="vi"
      className={`${oswald.variable} ${beVietnamPro.variable} ${jetBrainsMono.variable} dark`}
    >
      <head>
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover"
        />
      </head>
      <body
        suppressHydrationWarning
        className="bg-[#0b0a06] text-[#ece5c8] font-sans antialiased overflow-hidden select-none"
      >
        {children}
      </body>
    </html>
  );
}
