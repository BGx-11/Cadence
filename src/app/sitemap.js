import { site } from './site';

export default function sitemap() {
  return ['/', '/find-guitar-chords'].map(path => ({ url: site + path }));
}
