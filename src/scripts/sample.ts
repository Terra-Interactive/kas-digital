/**
 * Sample data (data simulasi). The figures match the prototype in the presentation:
 * pemasukan Rp 5.700.000, pengeluaran Rp 2.760.000, saldo Rp 2.940.000,
 * 48% of the RAB used, Transportasi at 118%.
 * Every sample entry carries sim: true so the bendahara can remove them in one go.
 */
import type { Data, Jenis, Pos, Tx, Verif } from './types';

const RAB: [string, string, number][] = [
  ['konsumsi', 'Konsumsi', 1500000],
  ['dekorasi', 'Dekorasi dan perlengkapan', 1200000],
  ['publikasi', 'Publikasi', 600000],
  ['sewa', 'Sewa alat (sound, proyektor)', 1000000],
  ['hadiah', 'Hadiah dan sertifikat', 700000],
  ['transport', 'Transportasi', 400000],
  ['takterduga', 'Dana tak terduga', 300000],
];

// id, date, kind, pos or sumber, amount, description, has receipt, approved
const TX: [string, string, Jenis, string, number, string, boolean, boolean][] = [
  ['s01', '2026-11-03', 'masuk', 'Dana himpunan', 3000000, 'Alokasi kas himpunan untuk proker', true, true],
  ['s02', '2026-11-05', 'masuk', 'Iuran panitia', 1200000, 'Iuran panitia, 24 orang', true, true],
  ['s03', '2026-11-12', 'masuk', 'Sponsor', 1500000, 'Sponsor percetakan lokal', true, true],
  ['s04', '2026-11-08', 'keluar', 'konsumsi', 280000, 'Konsumsi rapat koordinasi', true, true],
  ['s05', '2026-11-15', 'keluar', 'dekorasi', 390000, 'Kain backdrop dan lakban', true, true],
  ['s06', '2026-11-22', 'keluar', 'dekorasi', 250000, 'Balon dan tali', true, true],
  ['s07', '2026-11-18', 'keluar', 'publikasi', 350000, 'Cetak poster A3, 50 lembar', true, true],
  ['s08', '2026-11-25', 'keluar', 'sewa', 500000, 'DP sewa sound system', true, true],
  ['s09', '2026-12-02', 'keluar', 'hadiah', 520000, 'Cetak sertifikat dan plakat', true, true],
  ['s10', '2026-12-05', 'keluar', 'transport', 300000, 'Ongkos angkut perlengkapan', true, true],
  ['s11', '2026-12-06', 'keluar', 'transport', 170000, 'Bensin survei lokasi', false, true],
  ['s12', '2026-12-14', 'keluar', 'konsumsi', 450000, 'Snack gladi bersih', false, false],
  ['s13', '2026-12-15', 'masuk', 'Dana alumni/kakak tingkat', 500000, 'Dana dari alumni angkatan 2020', true, false],
];

export function sampleData(): Data {
  const rab: Record<string, Pos> = {};
  RAB.forEach(([id, nama, anggaran], i) => (rab[id] = { nama, anggaran, urut: i + 1 }));
  const tx: Record<string, Tx> = {};
  const verif: Record<string, Verif> = {};
  TX.forEach(([id, t, jenis, kat, jumlah, ket, nota, ok], i) => {
    const at = Date.parse(t) + i;
    tx[id] = { jenis, tgl: t, jumlah, ket, ...(jenis === 'masuk' ? { sumber: kat } : { pos: kat }), pihak: '', nota: nota ? 'sim' : '', link: '', by: '', sim: true, at };
    if (ok) verif[id] = { status: 'disetujui', jenis, tgl: t, jumlah, ket, kat, nota, bukti: nota ? 'sim' : '', sim: true, at: at + 86400000 };
  });
  return {
    cfg: { proker: { nama: 'Proker contoh: festival komunikasi', periode: 'Periode simulasi Nov – Des 2026' } },
    rab,
    tx,
    verif,
    mit: {},
  };
}
