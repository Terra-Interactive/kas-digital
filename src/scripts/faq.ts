/**
 * Landing page FAQ: smooth open and close for the native <details> items.
 *
 * A <details> element snaps open and shut by itself, and its closed content isn't
 * rendered, so CSS alone can't animate the height in every browser. Here the click
 * is taken over: the item stays open while its answer animates (height and a soft
 * fade), and only then gets closed for real. Opening one item closes the others the
 * same way. Without JavaScript, or with "reduce motion" on, the native behaviour
 * stays: items just open and close at once.
 */

const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)'; // same "expo out" curve as the rest of the site
const OPEN_MS = 420;
const CLOSE_MS = 300;

const items = [...document.querySelectorAll<HTMLDetailsElement>('.faq-item')];
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const running = new WeakMap<HTMLDetailsElement, Animation[]>();

const closing = (el: HTMLDetailsElement) => el.classList.contains('is-closing');

/** Drops the animations of an item and puts it back to its normal CSS state. */
function stop(el: HTMLDetailsElement) {
  for (const a of running.get(el) ?? []) a.cancel();
  running.delete(el);
  el.classList.remove('is-closing');
}

function animateItem(el: HTMLDetailsElement, willOpen: boolean) {
  const panel = el.querySelector<HTMLElement>('.faq-a');
  const inner = panel?.firstElementChild as HTMLElement | null;
  if (!panel || !inner) {
    el.open = willOpen;
    return;
  }
  // Where the animation starts. Measured first, so an item that is clicked again
  // halfway continues from the height it has reached instead of jumping.
  const fromHeight = el.open ? panel.getBoundingClientRect().height : 0;
  const fromOpacity = el.open ? Number(getComputedStyle(inner).opacity) : 0;

  stop(el);
  if (willOpen) el.open = true;
  else el.classList.add('is-closing'); // the icon turns back to + right away
  const toHeight = willOpen ? panel.scrollHeight : 0;

  const duration = willOpen ? OPEN_MS : CLOSE_MS;
  const height = panel.animate([{ height: `${fromHeight}px` }, { height: `${toHeight}px` }], {
    duration,
    easing: EASE,
    fill: 'forwards',
  });
  const fade = inner.animate(
    willOpen
      ? [{ opacity: fromOpacity, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }]
      : [{ opacity: fromOpacity }, { opacity: 0 }],
    { duration: willOpen ? duration : duration * 0.6, delay: willOpen ? 60 : 0, easing: EASE, fill: 'both' },
  );

  const anims = [height, fade];
  running.set(el, anims);
  Promise.all(anims.map((a) => a.finished))
    .then(() => {
      if (running.get(el) !== anims) return; // clicked again meanwhile: the newer animation owns the item
      if (!willOpen) el.open = false; // closed before the animations are dropped, so no frame shows the full answer
      stop(el);
    })
    .catch(() => {
      /* cancelled by a newer click */
    });
}

for (const el of items) {
  el.querySelector('summary')?.addEventListener('click', (e) => {
    const willOpen = !el.open || closing(el);
    if (reduced.matches) {
      // Native toggling, but still one open at a time.
      if (willOpen) for (const other of items) if (other !== el) other.open = false;
      return;
    }
    e.preventDefault();
    if (willOpen) for (const other of items) if (other !== el && other.open && !closing(other)) animateItem(other, false);
    animateItem(el, willOpen);
  });
}
