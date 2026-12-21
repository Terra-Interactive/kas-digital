/** Markup pieces shared by the views. Every value passes through esc(). */
import { esc, pct, rp } from '../format';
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

export const noProofTag = '<span class="tag tag-no">Tanpa nota</span>';

export const empty = (text: string) => `<p class="kt-empty">${esc(text)}</p>`;

export const amount = (jenis: string | undefined, n: number) =>
  `<span class="kt-amt ${jenis === 'masuk' ? 'is-in' : 'is-out'}">${jenis === 'masuk' ? '+' : '−'} ${rp(n)}</span>`;
