/** Verifikasi bendahara: approve or reject each entry, and the full ledger. */
import { $, $$, esc, httpsOnly, num, tgl } from '../format';
import { app, by, hasProof, posName, statusOf, store, txRows, type TxRow } from '../state';
import type { Status, Verif } from '../types';
import { askReason, confirmBox, toast } from '../ui';
import { amount, empty, noProofTag, statusTag } from './parts';

let filter: Status = 'menunggu';
const FILTER_NAME: Record<Status, string> = { menunggu: 'Menunggu', disetujui: 'Disetujui', ditolak: 'Ditolak' };

function proof(x: TxRow) {
  const url = store().notaUrl(x.nota || '');
  if (url && x.notaType === 'application/pdf')
    return `<a class="kt-thumb" href="${esc(url)}" target="_blank" rel="noopener">Nota PDF<br>buka</a>`;
  if (url) return `<a class="kt-thumb" href="${esc(url)}" target="_blank" rel="noopener"><img src="${esc(url)}" alt="Foto nota ${esc(x.ket)}" loading="lazy"></a>`;
  if (x.nota === 'sim') return '<div class="kt-thumb">Nota ada<br><small>(data simulasi)</small></div>';
  const l = httpsOnly(x.link);
  if (l) return `<a class="kt-thumb" href="${esc(l)}" target="_blank" rel="noopener">Nota di Google Drive<br>buka link</a>`;
  return '<div class="kt-thumb is-missing">Tanpa nota</div>';
}

function card(x: TxRow, canDecide: boolean) {
  const v = app.data.verif[x.id];
  const has = hasProof(x);
  const kat = x.jenis === 'masuk' ? x.sumber : posName(x.pos);
  const actions = !canDecide
    ? ''
    : filter === 'menunggu'
      ? `<div class="flex flex-wrap gap-2"><button type="button" class="btn btn-primary" data-ok="${esc(x.id)}"><span>Setujui</span></button><button type="button" class="btn" data-reject="${esc(x.id)}">Tolak…</button></div>`
      : `<button type="button" class="btn" data-undo="${esc(x.id)}">Kembalikan ke menunggu</button>`;
  return `<article class="kt-card${has ? '' : ' is-missing'}">
    ${proof(x)}
    <div class="min-w-0">
      <div class="flex flex-wrap items-baseline justify-between gap-2">${amount(x.jenis, x.jumlah)}${statusTag(statusOf(x.id))}</div>
      <p class="font-semibold mt-1">${esc(x.ket)}</p>
      <dl class="kt-dl">
        <dt>Tanggal</dt><dd>${tgl(x.tgl)}</dd>
        <dt>${x.jenis === 'masuk' ? 'Sumber' : 'Pos'}</dt><dd>${esc(kat)}</dd>
        <dt>Pihak</dt><dd>${esc(x.pihak) || '—'} <span class="text-muted">· tidak tampil ke anggota</span></dd>
        <dt>Dicatat</dt><dd>${esc(store().nameOf(x.by))}</dd>
        ${v?.alasan ? `<dt>Alasan tolak</dt><dd>${esc(v.alasan)}</dd>` : ''}
        ${has ? '' : '<dt class="text-accent">Perhatian</dt><dd class="text-accent">Belum ada nota. Minta panitia melengkapi sebelum LPJ.</dd>'}
      </dl>
      ${actions}
    </div>
  </article>`;
}

export function renderVerify() {
  const locked = app.view < 1;
  $('#ver-lock').hidden = !locked;
  $('#ver-body').hidden = locked;
  const canDecide = app.view >= 2;
  $('#ver-ro').hidden = canDecide;

  for (const b of $$<HTMLButtonElement>('#vf [data-f]')) {
    const f = b.dataset.f as Status;
    const n = Object.keys(app.data.tx).filter((id) => statusOf(id) === f).length;
    b.setAttribute('aria-selected', String(f === filter));
    b.innerHTML = `${FILTER_NAME[f]} <span class="pill">${n}</span>`;
  }

  const rows = txRows()
    .filter((x) => statusOf(x.id) === filter)
    .sort((a, b) => (filter === 'menunggu' ? num(a.at) - num(b.at) : num(b.at) - num(a.at)));
  $('#v-cards').innerHTML = rows.length
    ? rows.map((x) => card(x, canDecide)).join('')
    : empty(filter === 'menunggu' ? 'Tidak ada transaksi yang menunggu. Semua sudah diperiksa.' : `Belum ada transaksi berstatus ${filter}.`);

  const all = txRows().sort((a, b) => String(a.tgl).localeCompare(String(b.tgl)) || num(a.at) - num(b.at));
  $('#bk tbody').innerHTML = all.length
    ? all
        .map(
          (x) => `<tr>
      <td>${tgl(x.tgl)}</td><td>${esc(x.ket)}</td>
      <td>${x.jenis === 'masuk' ? `Masuk · ${esc(x.sumber)}` : esc(posName(x.pos))}</td>
      <td>${esc(x.pihak)}</td>
      <td class="num">${x.jenis === 'masuk' ? '+' : '−'} ${esc(num(x.jumlah).toLocaleString('id-ID'))}</td>
      <td>${hasProof(x) ? 'Ada' : noProofTag}</td><td>${statusTag(statusOf(x.id))}</td>
    </tr>`,
        )
        .join('')
    : `<tr><td colspan="7">${empty('Buku kas masih kosong.')}</td></tr>`;

  const hasSample = Object.values(app.data.tx).some((x) => x?.sim) || Object.values(app.data.verif).some((v) => v?.sim);
  $('#sim-row').hidden = !(canDecide && hasSample);
}

async function approve(id: string) {
  const x = app.data.tx[id];
  if (!x) return;
  const doc: Verif = {
    status: 'disetujui',
    jenis: x.jenis,
    tgl: x.tgl,
    jumlah: num(x.jumlah),
    ket: x.ket,
    kat: x.jenis === 'masuk' ? x.sumber : x.pos,
    nota: hasProof(x),
    sim: !!x.sim,
    by: by(),
    at: Date.now(),
  };
  if (await store().put('verif', id, doc)) toast('Disetujui. Ringkasan anggota diperbarui.');
}

async function reject(id: string) {
  const x = app.data.tx[id];
  if (!x) return;
  const reason = await askReason(x.ket);
  if (!reason) return;
  if (await store().put('verif', id, { status: 'ditolak', alasan: reason, sim: !!x.sim, by: by(), at: Date.now() } satisfies Verif))
    toast('Ditolak. Panitia bisa melihat alasannya.');
}

function copyLedger() {
  const clean = (s: unknown) => String(s ?? '').replace(/[\t\r\n]+/g, ' ');
  const head = ['Tanggal', 'Jenis', 'Pos/Sumber', 'Keterangan', 'Pihak', 'Jumlah', 'Nota', 'Status'];
  const rows = txRows()
    .sort((a, b) => String(a.tgl).localeCompare(String(b.tgl)))
    .map((x) =>
      [x.tgl, x.jenis === 'masuk' ? 'Pemasukan' : 'Pengeluaran', x.jenis === 'masuk' ? x.sumber : posName(x.pos), x.ket, x.pihak, (x.jenis === 'masuk' ? 1 : -1) * num(x.jumlah), hasProof(x) ? 'Ada' : 'Tidak ada', statusOf(x.id)]
        .map(clean)
        .join('\t'),
    );
  return [head.join('\t'), ...rows].join('\n');
}

export function bindVerify() {
  $('#vf').addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-f]');
    if (!b) return;
    filter = b.dataset.f as Status;
    renderVerify();
  });

  $('#v-cards').addEventListener('click', async (e) => {
    const t = e.target as Element;
    const ok = t.closest<HTMLButtonElement>('[data-ok]');
    const rj = t.closest<HTMLElement>('[data-reject]');
    const un = t.closest<HTMLElement>('[data-undo]');
    if (ok) {
      ok.disabled = true;
      await approve(ok.dataset.ok!);
      ok.disabled = false;
    }
    if (rj) await reject(rj.dataset.reject!);
    if (un && (await store().del('verif', un.dataset.undo!))) toast('Dikembalikan ke antrean.');
  });

  $('#b-copy').addEventListener('click', async () => {
    const text = copyLedger();
    try {
      await navigator.clipboard.writeText(text);
      $('#copybox').hidden = true;
      toast('Tersalin. Tempel di sel A1 Google Sheets.');
    } catch {
      const ta = $<HTMLTextAreaElement>('#copyta');
      ta.value = text;
      $('#copybox').hidden = false;
      ta.focus();
      ta.select();
    }
  });

  $('#b-sim').addEventListener('click', async () => {
    const yes = await confirmBox('Hapus data simulasi?', 'Semua contoh transaksi dan verifikasinya dihapus. Pos RAB tetap ada.', 'Hapus');
    if (!yes) return;
    let n = 0;
    for (const col of ['verif', 'tx'] as const)
      for (const [id, v] of Object.entries(app.data[col])) if (v?.sim && (await store().del(col, id))) n++;
    toast(n ? 'Data simulasi dihapus.' : 'Tidak ada yang dihapus.');
  });
}
