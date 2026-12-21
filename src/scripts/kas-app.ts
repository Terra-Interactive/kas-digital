/** Entry point of the ledger page (pages/kas.astro). */
import { $, $$ } from './format';
import { app, pendingCount } from './state';
import { connect } from './store';
import { initThemeSwitch } from './theme';
import { ROLE_NAME, type Role } from './types';
import { initDialogs, toast } from './ui';
import { bindInput, renderInput } from './views/input';
import { bindRab, renderRab } from './views/rab';
import { renderSummary } from './views/summary';
import { bindVerify, renderVerify } from './views/verify';

const UI_KEY = 'kas-terbuka:ui';
const TABS = ['ringkasan', 'input', 'verifikasi', 'rab'] as const;
/** Tabs only panitia and bendahara see. */
const STAFF_TABS = ['input', 'verifikasi'] as const;

/* ------------------------------------------------------------------ */
/* Rendering                                                           */
/* ------------------------------------------------------------------ */

let pending = false;
/** Redraw everything. Waits while someone is typing in a table row, so nothing is wiped. */
function render() {
  if (!app.store) return;
  if (document.activeElement?.closest('[data-live]')) {
    pending = true;
    return;
  }
  pending = false;
  renderHead();
  renderSummary();
  renderInput();
  renderVerify();
  renderRab();
}
document.addEventListener('focusout', () => setTimeout(() => pending && render(), 50));

function renderHead() {
  const c = app.data.cfg.proker;
  $('#pk-nama').textContent = c?.nama || (app.ready ? 'Program kerja belum diberi nama' : 'Memuat…');
  $('#pk-periode').textContent = c?.periode || '';
  const level = app.store!.level;
  for (const b of $$<HTMLButtonElement>('#roles [data-r]')) {
    const r = Number(b.dataset.r) as Role;
    b.disabled = r > level;
    b.setAttribute('aria-pressed', String(r === app.view));
  }
  $('#rolehint').textContent =
    app.store!.mode === 'shared'
      ? `Akses Anda: ${ROLE_NAME[level]}${app.view < level ? ` · meninjau tampilan ${ROLE_NAME[app.view].toLowerCase()}` : ''}`
      : 'Mode demo: semua peran bisa dicoba.';
  const n = pendingCount();
  const badge = $('#badge');
  badge.hidden = !n || app.view < 1;
  badge.textContent = String(n);
  // Anggota neither record nor verify: hide those tabs from them.
  for (const t of STAFF_TABS) $(`[data-tab="${t}"]`).hidden = app.view < 1;
  showTab();
}

/* ------------------------------------------------------------------ */
/* Tabs and roles                                                      */
/* ------------------------------------------------------------------ */

function showTab() {
  const h = location.hash.slice(1);
  const allowed =
    (TABS as readonly string[]).includes(h) && !((STAFF_TABS as readonly string[]).includes(h) && app.store && app.view < 1);
  const tab = allowed ? h : 'ringkasan';
  for (const t of TABS) $(`#v-${t}`).hidden = t !== tab;
  for (const a of $$<HTMLAnchorElement>('[data-tab]')) a.setAttribute('aria-selected', String(a.dataset.tab === tab));
}

function loadUi(): { view?: number } {
  try {
    return JSON.parse(localStorage.getItem(UI_KEY) || '{}') || {};
  } catch {
    return {};
  }
}
function saveUi(v: { view: number }) {
  try {
    localStorage.setItem(UI_KEY, JSON.stringify(v));
  } catch {}
}

/* ------------------------------------------------------------------ */
/* Start                                                               */
/* ------------------------------------------------------------------ */

/** On a phone, .stack tables show each cell with its column name (kas.css reads data-l). */
function labelStackTables() {
  new MutationObserver(() => {
    for (const c of document.querySelectorAll<HTMLTableCellElement>('.stack td:not([data-l])')) {
      let i = 0;
      let p = c.previousElementSibling as HTMLTableCellElement | null;
      while (p) {
        i += p.colSpan;
        p = p.previousElementSibling as HTMLTableCellElement | null;
      }
      c.dataset.l = c.closest('table')?.rows[0]?.cells[i]?.textContent || '';
    }
  }).observe(document.body, { childList: true, subtree: true });
}

async function start() {
  labelStackTables();
  initThemeSwitch();
  initDialogs();
  showTab();
  addEventListener('hashchange', showTab);
  bindInput();
  bindVerify();
  bindRab();

  const note = $('#modenote');
  app.store = await connect({
    onData(d) {
      app.data = d;
      app.ready = true;
      render();
    },
    onNote(msg, warn) {
      note.textContent = msg;
      note.classList.toggle('is-warn', !!warn);
    },
    onError: toast,
  });

  const saved = loadUi().view;
  app.view = Math.min(saved == null ? app.store.level : Number(saved), app.store.level) as Role;
  $('#roles').addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('[data-r]');
    if (!b || b.disabled) return;
    app.view = Math.min(Number(b.dataset.r), app.store!.level) as Role;
    saveUi({ view: app.view });
    render();
  });
  render();
}

start();
