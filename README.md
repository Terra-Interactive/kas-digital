# Kas Terbuka

Kas Terbuka adalah aplikasi pencatatan kas untuk program kerja organisasi mahasiswa. Panitia mencatat pemasukan dan pengeluaran beserta bukti transaksi, bendahara memverifikasi catatan, dan anggota melihat ringkasan keuangan tanpa nama pembayar atau penerima.

## Fitur

- Ringkasan saldo, pemasukan, pengeluaran, sisa anggaran, serapan per pos, dan pemasukan per sumber.
- Pencatatan transaksi dengan foto nota atau tautan Google Drive.
- Pemeriksaan dan persetujuan transaksi oleh bendahara.
- Perbandingan Rencana Anggaran Biaya (RAB) dengan realisasi; pos yang terlampaui ditandai merah.
- Nota setiap pengeluaran yang disetujui bisa dibuka semua peran dari tabel RAB sebagai bukti transparansi.
- Salinan buku kas yang dapat ditempel ke Google Sheets.
- Data contoh agar alur aplikasi dapat dicoba.

Ringkasan anggota hanya menghitung transaksi yang telah disetujui bendahara. Nama pihak yang diisi panitia tidak ditampilkan kepada anggota. Nota transaksi yang disetujui ikut terlihat oleh anggota, termasuk nama yang tercetak di nota.

## Mode penyimpanan

| Lingkungan | Penyimpanan | Keterangan |
| --- | --- | --- |
| Claude artifact | Basis data bersama | Hak akses Viewer, Contributor, dan Editor digunakan untuk anggota, panitia, dan bendahara. |
| Pengembangan lokal, Vercel, atau salinan lokal | `localStorage` pada peramban | Data hanya tersedia di peramban tersebut dan dimulai dengan data simulasi. |

Mode lokal tidak menyinkronkan data antarperamban atau perangkat. Foto nota disimpan sebagai data lokal pada peramban; untuk PDF, gunakan tautan Google Drive.

## Persyaratan

- Node.js 22 atau lebih baru
- npm

## Menjalankan secara lokal

```sh
npm install
npm run dev
```

Buka alamat yang ditampilkan oleh Astro, biasanya `http://localhost:4321`.

## Perintah pengembangan

```sh
npm run check            # Memeriksa tipe TypeScript
npm run build            # Membuat build untuk Vercel di dist/
npm run build:artifact   # Membuat build dengan path relatif
npm run preview          # Meninjau build secara lokal
```

## Struktur proyek

```text
src/
  pages/          Halaman pengenalan dan buku kas
  components/     Komponen kepala halaman, identitas, dan tema
  scripts/        Logika aplikasi, penyimpanan, perhitungan, dan tampilan
  styles/         Gaya global, buku kas, dan halaman pengenalan
public/           Skrip dan aset statis
scripts/          Utilitas untuk proses build
```

## Lisensi

MIT
