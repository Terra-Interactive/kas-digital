/** App state and the figures derived from it. */
import { num } from './format';
import type { Store } from './store';
import { emptyData, type Data, type Role, type Status, type Tx, type Verif } from './types';

export const app = {
  data: emptyData() as Data,
  store: null as Store | null,
  /** The role whose view is shown; never above store.level. */
  view: 2 as Role,
  ready: false,
};

export const store = () => app.store!;
/** Who recorded or decided something, as stored in `by`. */
export const by = () => (app.store?.mode === 'shared' ? app.store.me || '' : 'Anda');

export interface PosRow {
  id: string;
  nama: string;
  anggaran: number;
  urut: number;
  real: number;
}

export const rabList = () =>
  Object.entries(app.data.rab)
    .map(([id, r]) => ({ id, nama: String(r?.nama || id), anggaran: num(r?.anggaran), urut: num(r?.urut) }))
    .sort((a, b) => a.urut - b.urut || a.nama.localeCompare(b.nama));

export const posName = (id: string | undefined) => {
  const r = id ? app.data.rab[id] : undefined;
  return r ? String(r.nama || id) : String(id || '—');
};

export type TxRow = Tx & { id: string };
export const txRows = (): TxRow[] => Object.entries(app.data.tx).map(([id, x]) => ({ ...x, id, jumlah: num(x?.jumlah) }));

export const statusOf = (id: string): Status => app.data.verif[id]?.status ?? 'menunggu';
export const pendingCount = () => Object.keys(app.data.tx).filter((id) => statusOf(id) === 'menunggu').length;

export type Approved = Verif & { id: string; jumlah: number };
export const approved = (): Approved[] =>
  Object.entries(app.data.verif)
    .filter(([, v]) => v?.status === 'disetujui')
    .map(([id, v]) => ({ ...v, id, jumlah: num(v.jumlah) }));

/**
 * The receipt of an approved entry. Approvals carry it (bukti); older ones don't,
 * so staff fall back to the transaction, and anggota see that a receipt exists.
 */
export function proofOf(v: Approved) {
  if (v.bukti || v.link) return { nota: v.bukti, type: v.buktiType, link: v.link };
  const x = app.data.tx[v.id];
  if (x) return { nota: x.nota, type: x.notaType, link: x.link };
  return { held: !!v.nota };
}

/** Everything the summary and the RAB table show, from approved entries only. */
export function totals() {
  const ap = approved();
  const rab = rabList();
  const masuk = ap.filter((v) => v.jenis === 'masuk').reduce((s, v) => s + v.jumlah, 0);
  const keluar = ap.filter((v) => v.jenis === 'keluar').reduce((s, v) => s + v.jumlah, 0);
  const per: Record<string, number> = {};
  const src: Record<string, number> = {};
  for (const v of ap) {
    const k = String(v.kat ?? '');
    if (v.jenis === 'keluar') per[k] = (per[k] || 0) + v.jumlah;
    else src[k] = (src[k] || 0) + v.jumlah;
  }
  const rabTot = rab.reduce((s, r) => s + r.anggaran, 0);
  const pos: PosRow[] = rab.map((r) => ({ ...r, real: per[r.id] || 0 }));
  // Spending on a line that was later removed from the RAB still shows up.
  const known = new Set(rab.map((r) => r.id));
  for (const k of Object.keys(per)) if (!known.has(k)) pos.push({ id: k, nama: k, anggaran: 0, urut: 999, real: per[k] });
  const over = pos.filter((p) => p.anggaran > 0 && p.real > p.anggaran);
  const withNota = ap.filter((v) => v.nota).length;
  return { ap, masuk, keluar, saldo: masuk - keluar, rabTot, sisa: rabTot - keluar, pos, src, over, withNota };
}

export const hasProof = (x: Tx) => !!(x.nota || /^https:\/\//i.test(x.link || ''));
