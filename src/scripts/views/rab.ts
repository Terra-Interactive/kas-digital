/** RAB vs realisasi: lines over budget turn red and need a note from whoever is responsible. */
import { $, esc, num, pct, rp } from '../format';
import { app, by, rabList, store, totals } from '../state';
import { toast } from '../ui';
import { empty } from './parts';

export function renderRab() {
  const t = totals();
  const edit = app.view >= 2;
  const canNote = app.view >= 1;
  $('#rab-admin').hidden = !edit;

  $('#rt tbody').innerHTML = t.pos.length
    ? t.pos
        .map((p) => {
          const over = p.anggaran > 0 && p.real > p.anggaran;
          const note = String(app.data.mit[p.id]?.teks || '');
          const id = esc(p.id);
          const mit = canNote
            ? `<div class="kt-mit${over && !note ? ' is-required' : ''}">
                <textarea id="m-${id}" rows="1" maxlength="300" class="text-input" placeholder="${over ? 'Wajib diisi: alasan dan solusi' : 'Opsional'}" aria-label="Catatan mitigasi ${esc(p.nama)}">${esc(note)}</textarea>
                <button type="button" class="btn btn-sm" data-note="${id}">Simpan</button>
              </div>`
            : note
              ? esc(note)
              : over
                ? '<span class="text-accent">Menunggu catatan dari penanggung jawab</span>'
                : '—';
          const budget =
            edit && app.data.rab[p.id]
              ? `<div class="kt-inline"><input type="number" id="a-${id}" class="text-input" value="${p.anggaran}" min="0" step="1" inputmode="numeric" aria-label="Anggaran ${esc(p.nama)}"><button type="button" class="btn btn-sm" data-budget="${id}">Ubah</button></div>`
              : rp(p.anggaran);
          return `<tr class="${over ? 'is-over' : ''}">
          <td>${esc(p.nama)}${over ? '<span class="kt-over-label">Melebihi anggaran</span>' : ''}</td>
          <td class="num">${budget}</td><td class="num">${rp(p.real)}</td><td class="num">${rp(p.anggaran - p.real)}</td>
          <td class="num">${p.anggaran > 0 ? `${pct(p.real, p.anggaran)}%` : '—'}</td><td>${mit}</td>
        </tr>`;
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
    const n = t.closest<HTMLButtonElement>('[data-note]');
    const b = t.closest<HTMLButtonElement>('[data-budget]');
    if (n) {
      const id = n.dataset.note!;
      const text = $<HTMLTextAreaElement>(`#m-${CSS.escape(id)}`).value.trim();
      n.blur();
      if (text) {
        if (await store().put('mit', id, { teks: text, by: by(), at: Date.now() })) toast('Catatan mitigasi disimpan.');
      } else if (app.data.mit[id] && (await store().del('mit', id))) toast('Catatan dihapus.');
    }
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
