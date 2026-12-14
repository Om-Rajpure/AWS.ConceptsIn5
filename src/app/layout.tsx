import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono, Manrope } from 'next/font/google';
import { SessionStatusProvider } from '@/components/auth/SessionStatusProvider';
import { getPublicEnv } from '@/lib/env';
import './globals.css';

const manrope = Manrope({
  subsets: ['latin'],
  variable: '--font-manrope',
  display: 'swap',
  weight: ['500', '600', '700', '800'],
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

const siteUrl = getPublicEnv().NEXT_PUBLIC_SITE_URL;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: 'ConceptsIn5 AWS Learning Hub',
  title: {
    default: 'ConceptsIn5 AWS Learning Hub',
    template: '%s | ConceptsIn5 AWS Learning Hub',
  },
  description:
    'Learn visually. Listen anytime. Practise confidently. Beginner-first AWS learning platform for Cloud Practitioner (CLF-C02) and core cloud architecture.',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon-32x32.png', type: 'image/png', sizes: '32x32' },
      { url: '/images/brand/logo-icon.png', type: 'image/png', sizes: '256x256' },
    ],
    shortcut: '/favicon.ico',
    apple: [{ url: '/apple-touch-icon.png', type: 'image/png', sizes: '180x180' }],
  },
  openGraph: {
    type: 'website',
    siteName: 'ConceptsIn5 AWS Learning Hub',
    title: 'ConceptsIn5 AWS Learning Hub',
    description:
      'Learn visually. Listen anytime. Practise confidently. Beginner-first AWS learning platform for Cloud Practitioner (CLF-C02) and core cloud architecture.',
    url: '/',
    images: [
      {
        url: '/images/brand/logo-full-color.png',
        width: 747,
        height: 163,
        alt: 'ConceptsIn5 AWS Learning Hub',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ConceptsIn5 AWS Learning Hub',
    description:
      'Learn visually. Listen anytime. Practise confidently. Beginner-first AWS learning platform.',
    images: ['/images/brand/logo-full-color.png'],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#C65D25',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-canvas text-ink antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-navy focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to main content
        </a>
        <SessionStatusProvider>{children}</SessionStatusProvider>
      </body>
    </html>
  );
}
