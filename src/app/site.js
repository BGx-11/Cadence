export const site = 'https://cadence.iambgx.in';
export const description = 'Find guitar chords, key and tempo from an audio file in your browser. Follow chord changes, edit estimates, slow down a song and loop sections with Cadence.';

export function pageMetadata(path, title, description) {
  const url = site + path;
  const image = { url: '/cadence.jpg', width: 1200, height: 630, alt: 'Cadence chord finder with a vinyl record and tonearm' };
  return {
    title, description, alternates: { canonical: url },
    openGraph: { title, description, url, type: 'website', siteName: 'Cadence', images: [image] },
    twitter: { title, description, card: 'summary_large_image', images: [image] },
  };
}
