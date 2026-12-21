/** Ringkasan anggota: totals from approved entries only, with no names. */
import { $, esc, num, pct, rp, tglShort } from '../format';
import { app, posName, totals } from '../state';
import { amount, bar, empty } from './parts';

export function renderSummary() {
  const t = totals();
  $('#s-saldo').textContent = rp(t.saldo);
  $('#s-in').textContent = rp(t.masuk);
  $('#s-out').textContent = rp(t.keluar);
  $('#s-rab').textContent = rp(t.rabTot);
  $('#s-sisa').textContent = rp(t.sisa);

  $('#s-bars').innerHTML = t.pos.length
    ? t.pos.map((p) => bar(p.nama, p.real, p.anggaran, true)).join('')
    : empty('Belum ada pos anggaran. Bendahara bisa menambahkannya di halaman RAB.');

  const src = Object.entries(t.src).sort((a, b) => b[1] - a[1]);
  $('#s-src').innerHTML = src.length ? src.map(([k, v]) => bar(k, v, t.masuk, false)).join('') : empty('Belum ada pemasukan terverifikasi.');

  $('#k-pakai').textContent = `${pct(t.keluar, t.rabTot)}%`;
  const kn = $('#k-nota');
  kn.textContent = t.ap.length ? `${pct(t.withNota, t.ap.length)}%` : '—';
  kn.classList.toggle('is-alert', t.ap.length > 0 && t.withNota < t.ap.length);
  const ko = $('#k-over');
  ko.textContent = String(t.over.length);
  ko.classList.toggle('is-alert', t.over.length > 0);
  $('#k-overp').textContent = t.over.length ? `Melewati RAB: ${t.over.map((p) => p.nama).join(', ')}.` : 'Tidak ada pos yang melewati RAB.';

  const list = t.ap
    .slice()
    .sort((a, b) => String(b.tgl).localeCompare(String(a.tgl)) || num(b.at) - num(a.at))
    .slice(0, 12);
  $('#s-list').innerHTML = list.length
    ? list
        .map(
          (v) => `<li class="kt-item">
      <span class="kt-date">${tglShort(v.tgl)}</span>
      <span class="kt-desc">${esc(v.ket)}<small>${v.jenis === 'masuk' ? `Pemasukan · ${esc(v.kat)}` : esc(posName(v.kat))}${v.nota ? '' : ' · <span class="text-danger">tanpa nota</span>'}</small></span>
      ${amount(v.jenis, v.jumlah)}
    </li>`,
        )
        .join('')
    : `<li>${empty(app.ready ? 'Belum ada transaksi yang diverifikasi.' : 'Memuat data…')}</li>`;
}
