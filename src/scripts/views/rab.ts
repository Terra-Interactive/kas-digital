/**
 * RAB vs realisasi: lines over budget turn red. Every line opens the approved spending
 * behind it, with the receipts, for everyone (Lihat nota, in the last column).
 */
import { $, esc, num, pct, rp, tglShort } from '../format';
import { app, proofOf, rabList, store, totals, type Approved } from '../state';
import { toast } from '../ui';
import { amount, empty, proofThumb } from './parts';

/** Lines whose receipts are open; kept across redraws. */
const open = new Set<string>();

function proofList(items: Approved[]) {
  if (!items.length) return empty('Belum ada pengeluaran terverifikasi di pos ini.');
  return `<ul class="kt-proofs">${items
    .map(
      (v) => `<li class="kt-pf">
      ${proofThumb(proofOf(v), String(v.ket ?? ''), 'kt-thumb-sm')}
      <div class="min-w-0"><span class="kt-date">${tglShort(v.tgl)}</span><p class="kt-pf-ket">${esc(v.ket)}</p>${amount('keluar', v.jumlah)}</div>
    </li>`,
    )
    .join('')}</ul>`;
}

export function renderRab() {
  const t = totals();
  const edit = app.view >= 2;
  $('#rab-admin').hidden = !edit;

  const spent: Record<string, Approved[]> = {};
  for (const v of t.ap) if (v.jenis === 'keluar') (spent[String(v.kat ?? '')] ||= []).push(v);
  for (const list of Object.values(spent)) list.sort((a, b) => String(a.tgl).localeCompare(String(b.tgl)) || num(a.at) - num(b.at));

  $('#rt tbody').innerHTML = t.pos.length
    ? t.pos
        .map((p) => {
          const items = spent[p.id] || [];
          const isOpen = open.has(p.id);
          const noProof = items.filter((v) => !v.nota).length;
          const over = p.anggaran > 0 && p.real > p.anggaran;
          const id = esc(p.id);
          const budget =
            edit && app.data.rab[p.id]
              ? `<div class="kt-inline"><input type="number" id="a-${id}" class="text-input" value="${p.anggaran}" min="0" step="1" inputmode="numeric" aria-label="Anggaran ${esc(p.nama)}"><button type="button" class="btn btn-sm" data-budget="${id}">Ubah</button></div>`
              : rp(p.anggaran);
          const toggle = items.length
            ? `<button type="button" class="kt-pf-btn" data-proofs="${id}" aria-expanded="${isOpen}" aria-controls="pf-${id}">${isOpen ? 'Tutup nota' : `Lihat nota (${items.length})`}</button>${noProof ? `<span class="kt-pf-miss">${noProof} tanpa nota</span>` : ''}`
            : '<span class="text-muted">—</span>';
          return `<tr class="${over ? 'is-over' : ''}">
          <td>${esc(p.nama)}${over ? '<span class="kt-over-label">Melebihi anggaran</span>' : ''}</td>
          <td class="num">${budget}</td><td class="num">${rp(p.real)}</td><td class="num">${rp(p.anggaran - p.real)}</td>
          <td class="num">${p.anggaran > 0 ? `${pct(p.real, p.anggaran)}%` : '—'}</td><td>${toggle}</td>
        </tr>${items.length ? `<tr class="kt-pf-row" id="pf-${id}"${isOpen ? '' : ' hidden'}><td colspan="6" data-l="">${proofList(items)}</td></tr>` : ''}`;
        })
        .join('')
    : `<tr><td colspan="6">${empty('Belum ada pos anggaran.')}</td></tr>`;
  $('#rt tfoot').innerHTML = t.pos.length
    ? `<tr><td>Total</td><td class="num">${rp(t.rabTot)}</td><td class="num">${rp(t.keluar)}</td><td class="num">${rp(t.sisa)}</td><td class="num">${pct(t.keluar, t.rabTot)}%</td><td></td></tr>`
    : '';

  // Fill the proker form unless someone is typing in it.
  const c = app.data.cfg.proker;
  for (const [sel, val] of [['#k-nama', c?.nama], ['#k-per', c?.periode]] as const) {
    const el = $<HTMLInputElement>(sel);
    if (document.activeElement !== el && !el.dataset.dirty) el.value = val || '';
  }
}

export function bindRab() {
  $('#rt').addEventListener('click', async (e) => {
    const t = e.target as Element;
    const pf = t.closest<HTMLButtonElement>('[data-proofs]');
    if (pf) {
      // Shown in place: a redraw would wait while the button has focus.
      const id = pf.dataset.proofs!;
      const row = document.getElementById(`pf-${id}`);
      const show = !open.has(id);
      if (show) open.add(id);
      else open.delete(id);
      if (row) row.hidden = !show;
      pf.setAttribute('aria-expanded', String(show));
      pf.textContent = show ? 'Tutup nota' : `Lihat nota (${row?.querySelectorAll('.kt-pf').length ?? 0})`;
      return;
    }
    const b = t.closest<HTMLButtonElement>('[data-budget]');
    if (b) {
      const id = b.dataset.budget!;
      const r = app.data.rab[id];
      const v = Math.round(num($<HTMLInputElement>(`#a-${CSS.escape(id)}`).value));
      b.blur();
      if (r && v >= 0 && (await store().put('rab', id, { ...r, anggaran: v }))) toast(`Anggaran ${r.nama} diubah.`);
    }
  });

  $('#fp').addEventListener('submit', async (e) => {
    e.preventDefault();
    const nama = $<HTMLInputElement>('#p-nama').value.trim();
    const anggaran = Math.round(num($<HTMLInputElement>('#p-ang').value));
    if (!nama) return toast('Isi nama pos.');
    const id = nama.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || Date.now().toString(36);
    if (app.data.rab[id]) return toast('Pos dengan nama itu sudah ada.');
    const urut = Math.max(0, ...rabList().map((r) => r.urut)) + 1;
    if (await store().put('rab', id, { nama, anggaran, urut })) {
      $<HTMLInputElement>('#p-nama').value = '';
      $<HTMLInputElement>('#p-ang').value = '';
      toast(`Pos ${nama} ditambahkan.`);
    }
  });

  for (const sel of ['#k-nama', '#k-per']) $(sel).addEventListener('input', (e) => ((e.target as HTMLElement).dataset.dirty = '1'));
  $('#fk').addEventListener('submit', async (e) => {
    e.preventDefault();
    const nama = $<HTMLInputElement>('#k-nama');
    const per = $<HTMLInputElement>('#k-per');
    if (await store().put('cfg', 'proker', { nama: nama.value.trim(), periode: per.value.trim() })) {
      delete nama.dataset.dirty;
      delete per.dataset.dirty;
      toast('Info proker disimpan.');
    }
  });
}
