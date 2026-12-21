/** Data model. Every collection is a map of id -> document, the same shape locally and in the shared store. */

export type Jenis = 'masuk' | 'keluar';
export type Status = 'menunggu' | 'disetujui' | 'ditolak';

/** 0 = anggota (read only), 1 = panitia (records), 2 = bendahara (verifies, edits RAB). */
export type Role = 0 | 1 | 2;
export const ROLE_NAME = ['Anggota', 'Panitia', 'Bendahara'] as const;

/** A transaction as panitia record it. Readable by panitia and bendahara only. */
export interface Tx {
  jenis: Jenis;
  tgl: string; // YYYY-MM-DD
  jumlah: number;
  ket: string;
  pos?: string; // RAB line id, for pengeluaran
  sumber?: string; // source of funds, for pemasukan
  pihak: string; // payer or payee: never shown to anggota
  nota: string; // asset id, a data: URL (local mode), 'sim' for sample data, or ''
  notaType?: string;
  link: string; // https link to the receipt in Google Drive
  by: string;
  sim?: boolean;
  at: number;
}

/**
 * The bendahara's decision. Approved entries copy only what anggota may see
 * (no pihak), so the summary is built from this collection alone.
 */
export interface Verif {
  status: 'disetujui' | 'ditolak';
  jenis?: Jenis;
  tgl?: string;
  jumlah?: number;
  ket?: string;
  kat?: string; // pos id or sumber
  nota?: boolean;
  /**
   * The receipt itself, shared with anggota as proof (Lihat nota on the RAB page):
   * the same reference as Tx.nota, its type, and the https Drive link. Never pihak.
   */
  bukti?: string;
  buktiType?: string;
  link?: string;
  alasan?: string;
  sim?: boolean;
  by?: string;
  at: number;
}

export interface Pos {
  nama: string;
  anggaran: number;
  urut: number;
}

export interface Mitigasi {
  teks: string;
  by: string;
  at: number;
}

export interface Proker {
  nama: string;
  periode: string;
}

export interface Data {
  cfg: Record<string, Proker>;
  rab: Record<string, Pos>;
  tx: Record<string, Tx>;
  verif: Record<string, Verif>;
  mit: Record<string, Mitigasi>;
}
export type Col = keyof Data;
export const COLS: Col[] = ['cfg', 'rab', 'tx', 'verif', 'mit'];

export const SUMBER = [
  'Dana himpunan',
  'Iuran anggota',
  'Iuran panitia',
  'Sponsor',
  'Dana alumni/kakak tingkat',
  'Subsidi ormawa',
  'Penjualan/usaha dana',
  'Lainnya',
];

export const emptyData = (): Data => ({ cfg: {}, rab: {}, tx: {}, verif: {}, mit: {} });
