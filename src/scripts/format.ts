/** Small helpers for text, money and dates. */

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Escape a value before it joins an HTML string. Everything stored is text, never markup. */
export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

export const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export const rp = (n: number) => (n < 0 ? '−' : '') + 'Rp ' + Math.abs(Math.round(num(n))).toLocaleString('id-ID');

export const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);

/** Today in the viewer's own time zone, as YYYY-MM-DD. */
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const parts = (s: unknown) => /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s ?? ''));
/** "3 Nov 2026". Already escaped. */
export const tgl = (s: unknown) => {
  const m = parts(s);
  return m ? `${+m[3]} ${BLN[+m[2] - 1]} ${m[1]}` : esc(s);
};
/** "3 Nov". Already escaped. */
export const tglShort = (s: unknown) => {
  const m = parts(s);
  return m ? `${+m[3]} ${BLN[+m[2] - 1]}` : esc(s);
};

/** Only https links are ever turned into <a href>. */
export const httpsOnly = (u: unknown) => (/^https:\/\//i.test(String(u ?? '')) ? String(u) : '');

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
export const $$ = <T extends HTMLElement = HTMLElement>(sel: string) => [...document.querySelectorAll<T>(sel)];
