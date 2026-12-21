/** Input panitia: record a transaction. It waits for the bendahara before it counts. */
import { $, esc, httpsOnly, newId, num, today, tglShort } from '../format';
import { app, by, hasProof, rabList, statusOf, store, txRows } from '../state';
import { SUMBER, type Jenis, type Tx } from '../types';
import { toast } from '../ui';
import { amount, empty, noProofTag, statusTag } from './parts';

let jenis: Jenis = 'keluar';

function setJenis(j: Jenis) {
  jenis = j;
  $('#j-keluar').setAttribute('aria-pressed', String(j === 'keluar'));
  $('#j-masuk').setAttribute('aria-pressed', String(j === 'masuk'));
  $('#w-pos').hidden = j !== 'keluar';
  $('#w-src').hidden = j !== 'masuk';
}

export function renderInput() {
  const locked = app.view < 1;
  $('#input-lock').hidden = !locked;
  $('#input-body').hidden = locked;

  // Keep the chosen pos while the list refreshes.
  const sel = $<HTMLSelectElement>('#f-pos');
  const opts = '<option value="">Pilih pos…</option>' + rabList().map((r) => `<option value="${esc(r.id)}">${esc(r.nama)}</option>`).join('');
  if (sel.dataset.opts !== opts) {
    const cur = sel.value;
    sel.innerHTML = opts;
    sel.dataset.opts = opts;
    sel.value = cur;
  }

  const s = store();
  const file = $<HTMLInputElement>('#f-nota');
  file.disabled = !s.canUpload;
  $('#f-nota-hint').textContent = s.canUpload ? '(foto atau PDF)' : '(unggah tidak tersedia untuk peran ini; pakai link Drive)';

  let rows = txRows();
  // In the shared ledger a panitia sees their own entries; the bendahara sees all.
  if (s.mode === 'shared' && s.level < 2 && s.me) rows = rows.filter((x) => x.by === s.me || !x.by);
  rows.sort((a, b) => num(b.at) - num(a.at));
  $('#i-list').innerHTML = rows.length
    ? rows
        .slice(0, 15)
        .map((x) => {
          const st = statusOf(x.id);
          const v = app.data.verif[x.id];
          const mine = s.mode === 'local' || x.by === s.me || s.level >= 2;
          return `<li class="kt-item">
        <span class="kt-date">${tglShort(x.tgl)}</span>
        <span class="kt-desc">${esc(x.ket)}
          <small class="kt-tags">${statusTag(st)}${hasProof(x) ? '' : noProofTag}${st === 'ditolak' && v?.alasan ? `<span>Alasan: ${esc(v.alasan)}</span>` : ''}</small>
          ${st === 'menunggu' && mine ? `<button type="button" class="btn btn-sm" data-withdraw="${esc(x.id)}">Tarik kembali</button>` : ''}
        </span>
        ${amount(x.jenis, x.jumlah)}
      </li>`;
        })
        .join('')
    : `<li>${empty('Belum ada catatan. Transaksi yang Anda kirim muncul di sini beserta statusnya.')}</li>`;
}

export function bindInput() {
  $('#f-src').innerHTML = SUMBER.map((s) => `<option>${esc(s)}</option>`).join('');
  $('#f-tgl').setAttribute('value', today());
  $<HTMLInputElement>('#f-tgl').value = today();
  $('#j-keluar').addEventListener('click', () => setJenis('keluar'));
  $('#j-masuk').addEventListener('click', () => setJenis('masuk'));
  setJenis('keluar');

  const form = $<HTMLFormElement>('#f');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#f-err');
    const go = $<HTMLButtonElement>('#f-go');
    err.hidden = true;
    const val = (id: string) => $<HTMLInputElement>(id).value.trim();
    const jml = Math.round(num(val('#f-jml')));
    const ket = val('#f-ket');
    const pos = val('#f-pos');
    const tg = val('#f-tgl');
    const link = val('#f-link');
    const problem = !tg
      ? 'Isi tanggal transaksi.'
      : jml <= 0
        ? 'Isi jumlah lebih dari nol.'
        : !ket
          ? 'Isi keterangan singkat.'
          : jenis === 'keluar' && !pos
            ? 'Pilih pos anggaran.'
            : link && !httpsOnly(link)
              ? 'Link nota harus diawali https://'
              : '';
    if (problem) {
      err.textContent = problem;
      err.hidden = false;
      return;
    }

    go.disabled = true;
    const label = go.querySelector('span')!;
    label.textContent = 'Mengirim…';
    try {
      const f = $<HTMLInputElement>('#f-nota').files?.[0];
      const up = f ? await store().upload(f) : null;
      const doc: Tx = {
        jenis,
        tgl: tg,
        jumlah: jml,
        ket,
        pihak: val('#f-pihak'),
        nota: up?.nota ?? '',
        notaType: up?.type ?? '',
        link: httpsOnly(link),
        by: by(),
        at: Date.now(),
        ...(jenis === 'keluar' ? { pos } : { sumber: val('#f-src') }),
      };
      if (await store().put('tx', newId(), doc)) {
        for (const id of ['#f-jml', '#f-ket', '#f-pihak', '#f-link', '#f-nota']) $<HTMLInputElement>(id).value = '';
        $<HTMLInputElement>('#f-tgl').value = today();
        toast(hasProof(doc) ? 'Tercatat. Menunggu verifikasi bendahara.' : 'Tercatat tanpa nota. Bendahara akan melihat tanda merah.');
      }
    } finally {
      go.disabled = false;
      label.textContent = 'Kirim ke bendahara';
    }
  });

  $('#i-list').addEventListener('click', async (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-withdraw]');
    if (b && (await store().del('tx', b.dataset.withdraw!))) toast('Catatan ditarik kembali.');
  });
}
