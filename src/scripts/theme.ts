/** Light/dark switch. public/boot.js applies the theme before paint; this flips it. */

const isDark = () => document.documentElement.classList.contains('dark');
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Circle reveal from the switch, where the browser supports view transitions. */
function transition(update: () => void, from: Element) {
  const start = (document as Document & { startViewTransition?: (cb: () => void) => unknown }).startViewTransition;
  if (!start || reducedMotion()) return update();
  const r = from.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const radius = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)));
  document.documentElement.style.setProperty('--reveal', `circle(${radius}px at ${x}px ${y}px)`);
  document.documentElement.style.setProperty('--reveal-from', `circle(0px at ${x}px ${y}px)`);
  start.call(document, update);
}

export function initThemeSwitch() {
  const sync = () => {
    for (const b of document.querySelectorAll<HTMLButtonElement>('.theme-switch')) {
      b.setAttribute('aria-pressed', String(isDark()));
      b.title = isDark() ? 'Ganti ke tema terang' : 'Ganti ke tema gelap';
    }
  };
  sync();
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  for (const b of document.querySelectorAll<HTMLButtonElement>('.theme-switch')) {
    b.addEventListener('click', () => {
      const set = (window as unknown as { __kasTheme?: (t: string) => void }).__kasTheme;
      const next = isDark() ? 'light' : 'dark';
      transition(() => (set ? set(next) : document.documentElement.classList.toggle('dark', next === 'dark')), b);
    });
  }
}
