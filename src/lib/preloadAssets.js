import { projects } from '../data/projects';
import { journalPosts } from '../data/journalPosts';
import { marineServices } from '../components/SeaObjectMorphCard/marineServices';
import { services } from '../components/ServiceCarousel/services';
import { oceanArtwork } from '../components/OceanWorld/oceanArtwork';
import { preloadFilm } from './siteFilms';

const images = new Set([
  '/images/hero/hero-coast-v3.webp', '/images/hero/hero-coast-v3-mobile.webp',
  '/images/hero/postcard-coast-v3.webp', '/images/syrena-studio-sculpture.png',
  '/images/about/wavy-lens.webp', '/images/about/lighthouse-postcard.webp', '/images/about/chrome-shell.webp',
  '/images/cta/shellphone-coastal.webp', '/images/cta/syrena-pattern.svg', '/images/cta/syrena-pattern-mobile.svg',
  '/images/work/campaign-press.webp', '/images/work/contact-dispatch.webp',
  '/artwork/reference-paper/theatre-still.webp', '/artwork/reference-paper/paper-surface.webp',
  '/artwork/reference-paper/wave-mark.svg', '/images/ocean-world/boat.jpg',
  '/images/SyrenaStudio_Ocean_Scrapbook_3D_Asset_Pack/assets/paper_dark.png',
  ...Object.values(oceanArtwork).map(art => art.url),
  ...projects.flatMap(project => project.image ? [project.image.src] : []),
  ...journalPosts.map(post => post.cover.src),
  ...services.map(service => '/images/service-posters/' + service.id + '-v2.webp'),
  ...marineServices.flatMap(service => ['/images/sea-triggers/' + service.image + '.webp', '/images/capabilities/' + service.id + '.webp']),
]);

const modules = import.meta.glob([
  '../pages/*/*.jsx', '../components/HeroPostcard/postcardStage.js',
  '../components/Footer/referencePaperStage.js', '../components/ProjectSwitch/switchStage.js',
  '../components/CalendarBlog/journalStage.js',
]);

function loadImage(url) {
  const image = new Image();
  image.src = url;
  return image.decode();
}

function waitFor(test, signal) {
  if (signal.aborted || test()) return Promise.resolve();
  return new Promise(resolve => {
    const finish = () => {
      observer.disconnect();
      signal.removeEventListener('abort', finish);
      resolve();
    };
    const observer = new MutationObserver(() => { if (test()) finish(); });
    observer.observe(document.getElementById('root'), {
      childList: true, subtree: true, attributeFilter: ['data-postcard-state'],
    });
    signal.addEventListener('abort', finish, { once: true });
  });
}

async function prepareOpeningScene(signal) {
  await waitFor(() => document.querySelector('#page-content, footer'), signal);
  const card = document.querySelector('[data-postcard-state]');
  if (card) await waitFor(() => !card.isConnected || card.dataset.postcardState !== 'loading', signal);
  if (signal.aborted) return;
  const visible = [...document.querySelectorAll('#page-content img')].filter(img => {
    const rect = img.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < innerHeight && rect.right > 0 && rect.left < innerWidth;
  });
  await Promise.allSettled(visible.map(img => { img.loading = 'eager'; return img.decode(); }));
}

export async function prepareSite(signal, progress) {
  // Defer starting requests until StrictMode's discarded mount has cleaned up.
  await Promise.resolve();
  if (signal.aborted) return;
  const fontLoads = new Set([...document.fonts].map(face =>
    face.style + ' ' + face.weight.split(' ')[0] + ' 16px ' + face.family));
  const tasks = [
    ...Object.values(modules),
    ...[...fontLoads].map(font => () => document.fonts.load(font, 'Syrena Studios — Let’s explore ↗')),
    ...[...images].map(url => () => loadImage(url)),
    async () => {
      const response = await fetch('/artwork/reference-paper/contours-v3.json', { signal });
      if (!response.ok) throw new Error('Paper geometry unavailable');
      await response.json();
    },
    ...marineServices.map(service => () => preloadFilm('/videos/services/' + service.video, signal)),
  ];
  const total = tasks.length + 1;
  let completed = 0;
  const settle = () => { if (!signal.aborted) progress.current.fraction = ++completed / total; };
  const opening = prepareOpeningScene(signal).then(() => {
    if (!signal.aborted) progress.current.sceneReady = true;
    settle();
  });
  let next = 0;
  async function worker() {
    while (!signal.aborted && next < tasks.length) {
      const load = tasks[next++];
      try { await load(); }
      catch (error) { if (!signal.aborted) console.warn('Startup asset unavailable.', error); }
      settle();
    }
  }
  await Promise.all([opening, ...Array.from({ length: 6 }, worker)]);
}
