import localFont from 'next/font/local';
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
  title: 'Cadence — Find chords and play along',
  description: 'Find chords in your music, follow guitar shapes, and practise tricky sections at your own speed. Audio stays on your device.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
