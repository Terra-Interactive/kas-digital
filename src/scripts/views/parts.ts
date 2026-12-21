/** Markup pieces shared by the views. Every value passes through esc(). */
import { esc, httpsOnly, pct, rp } from '../format';
import { store } from '../state';
import type { Status } from '../types';

/** A labelled bar. Red when `real` goes past `cap` and overruns matter. */
export function bar(label: string, real: number, cap: number, markOver: boolean) {
  const p = cap > 0 ? pct(real, cap) : real > 0 ? 100 : 0;
  const over = markOver && cap > 0 && real > cap;
  return `<div class="kt-bar${over ? ' is-over' : ''}">
    <div class="kt-bar-head"><span>${esc(label)}</span><b>${cap > 0 ? `${p}%` : ''}</b></div>
    <div class="kt-track"><div class="kt-fill" style="width:${Math.min(100, p)}%"></div></div>
    <small>${rp(real)}${cap > 0 ? ` dari ${rp(cap)}` : ''}</small>
  </div>`;
}

export function statusTag(s: Status) {
  if (s === 'disetujui') return '<span class="tag tag-ok">Disetujui</span>';
  if (s === 'ditolak') return '<span class="tag tag-no">Ditolak</span>';
  return '<span class="tag tag-wait">Menunggu</span>';
}

export interface Proof {
  nota?: string;
  type?: string;
  link?: string;
  /** A receipt exists but was approved before receipts were shared with anggota. */
  held?: boolean;
}

/** A receipt as a thumbnail that opens it: photo, PDF, Drive link, or a notice. */
export function proofThumb(p: Proof, label: string, cls = '') {
  const c = `kt-thumb${cls ? ` ${cls}` : ''}`;
  const url = store().notaUrl(p.nota || '');
  if (url && p.type === 'application/pdf') return `<a class="${c}" href="${esc(url)}" target="_blank" rel="noopener">Nota PDF<br>buka</a>`;
  if (url) return `<a class="${c}" href="${esc(url)}" target="_blank" rel="noopener"><img src="${esc(url)}" alt="Foto nota ${esc(label)}" loading="lazy"></a>`;
  if (p.nota === 'sim') return `<div class="${c}">Nota ada<br><small>(data simulasi)</small></div>`;
  const l = httpsOnly(p.link);
  if (l) return `<a class="${c}" href="${esc(l)}" target="_blank" rel="noopener">Nota di Google Drive<br>buka link</a>`;
  if (p.held) return `<div class="${c}">Nota ada<br><small>(dipegang bendahara)</small></div>`;
  return `<div class="${c} is-missing">Tanpa nota</div>`;
}

export const noProofTag = '<span class="tag tag-no">Tanpa nota</span>';

export const empty = (text: string) => `<p class="kt-empty">${esc(text)}</p>`;

export const amount = (jenis: string | undefined, n: number) =>
  `<span class="kt-amt ${jenis === 'masuk' ? 'is-in' : 'is-out'}">${jenis === 'masuk' ? '+' : '−'} ${rp(n)}</span>`;
