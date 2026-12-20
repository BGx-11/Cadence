import localFont from 'next/font/local';
import { description, pageMetadata, site } from './site';
import './globals.css';
import './landing.css';

const sans = localFont({
  src: '../../public/fonts/archivo-variable.woff2',
  variable: '--font-archivo',
  weight: '100 900',
});

const serif = localFont({
  src: '../../public/fonts/serif-italic.woff2',
  variable: '--font-serif',
  style: 'italic',
});

export const metadata = {
  metadataBase: new URL(site),
  applicationName: 'Cadence',
  authors: [{ name: 'BGx', url: 'https://iambgx.in/' }],
  ...pageMetadata('/', 'Cadence by BGx | Guitar chord finder for songs', description),
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
