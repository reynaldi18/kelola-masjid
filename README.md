# Kelola Masjid

Dashboard pengelolaan masjid untuk pengurus DKM: keuangan (catat transaksi, Infaq Jumat, persetujuan), laporan, kegiatan & petugas Jumat, data jamaah, dan halaman publik untuk jamaah. Dibangun dengan Next.js 16 (App Router) dan Supabase (Postgres + Auth + Storage).

Desain acuan ada di folder [`design/`](design/) (salinan artboard Claude Design).

## Fitur

| Halaman | Isi |
| --- | --- |
| `/beranda` | Ringkasan bulan ini, tren 6 bulan, transaksi terakhir, jadwal sholat, saldo per dana, petugas Jumat, kegiatan terdekat |
| `/keuangan` | Daftar transaksi per bulan dengan filter jenis/dana/kategori/status |
| `/keuangan/catat` | Catat uang masuk/keluar dalam 2 langkah: nominal → rincian (kategori, dana, akun, nota) |
| `/keuangan/infaq-jumat` | Input kotak amal + QRIS, saksi penghitung, lalu kartu **Laporan Kas Jumat** 1080×1080 untuk WhatsApp |
| `/keuangan/persetujuan` | Pengeluaran di atas batas menunggu persetujuan Ketua (setujui/tolak dengan alasan) |
| `/keuangan/[id]` | Detail transaksi, foto nota, dampak ke dana, riwayat, pembatalan (tidak pernah dihapus) |
| `/laporan` | Laporan periode (pekan/bulan/3 bulan/tahun), saldo per dana, per kategori, unduh CSV, cetak/PDF |
| `/kegiatan` | Kalender pekan/bulan, kegiatan rutin, petugas Jumat 4 pekan, pengumuman |
| `/jamaah` | Data jamaah dengan cari, tag, detail, tambah/ubah, hubungi via WhatsApp |
| `/publik` | Tanpa login: jadwal sholat, pengumuman, kegiatan pekan ini, ringkasan kas |
| `/publik/qris` | Kode QRIS infaq dan langkah pembayaran |

Aturan keuangan dijaga di database (trigger + RLS), bukan hanya di tampilan:

- **Dana terikat** (Zakat, Yatim) hanya bisa dipakai untuk kategori yang diizinkan.
- Pengeluaran di atas `masjid.batas_persetujuan` (contoh: Rp1.000.000) berstatus *menunggu* sampai disetujui Ketua.
- Saldo dana tidak boleh minus.
- Transaksi dibatalkan, bukan dihapus; semua perubahan masuk `log_audit`.
- Hak akses per peran: `admin` (Ketua), `bendahara`, `sekretaris`, `seksi`.

## Menjalankan secara lokal

Prasyarat: Node.js 20+, Docker Desktop, dan [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started).

```bash
npm install
```

```bash
supabase start
```

`supabase start` menjalankan Postgres, Auth, dan Storage di Docker, lalu menerapkan migrasi di `supabase/migrations/` dan data contoh di `supabase/seed.sql`.

Salin URL dan anon key ke `.env.local`:

```bash
supabase status -o env | grep -E '^(API_URL|ANON_KEY)=' | sed -e 's/^API_URL=/NEXT_PUBLIC_SUPABASE_URL=/' -e 's/^ANON_KEY=/NEXT_PUBLIC_SUPABASE_ANON_KEY=/' > .env.local
```

```bash
npm run dev
```

Buka <http://localhost:3000>. Halaman publik ada di <http://localhost:3000/publik>.

### Akun demo

Akun demo dibuat oleh `supabase/seed.sql` dan hanya ada di database lokal. Kata sandinya tercantum di komentar baris atas file tersebut.

| Email | Peran |
| --- | --- |
| `ketua@masjid.test` | Ketua DKM (admin): menyetujui pengeluaran besar |
| `bendahara@masjid.test` | Bendahara: mencatat transaksi dan Infaq Jumat |
| `sekretaris@masjid.test` | Sekretaris: kegiatan, petugas, pengumuman, jamaah |

Untuk mengulang data contoh dari awal:

```bash
supabase db reset
```

## Memakai Supabase cloud

1. Buat project di [supabase.com](https://supabase.com).
2. Hubungkan dan dorong skema (tanpa data contoh):

   ```bash
   supabase link --project-ref <ref-project>
   ```

   ```bash
   supabase db push
   ```

3. Isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` dari *Project Settings → API* di environment hosting (mis. Vercel).
4. Buat akun pengurus di *Authentication → Users*, lalu tambahkan barisnya ke tabel `pengurus` dengan peran yang sesuai.
5. Ubah profil masjid (nama, alamat, koordinat untuk jadwal sholat, batas persetujuan, data QRIS) di tabel `masjid`.

Jangan memakai akun demo atau `seed.sql` di project produksi.

## Struktur

```
supabase/migrations/   skema, trigger, fungsi RPC, RLS, bucket "nota"
supabase/seed.sql      data contoh Masjid Jami' Al-Ikhlas (Juli–Desember 2026)
src/proxy.ts           sesi Supabase + arahkan ke /login (pengganti middleware)
src/lib/data.ts        query server (pakai RLS sesuai pengguna yang login)
src/lib/sholat.ts      jadwal sholat kriteria Kemenag (adhan)
src/lib/format.ts      format Rupiah, tanggal WIB, tanggal Hijriah
src/app/(app)/         halaman pengurus (wajib login)
src/app/publik/        halaman jamaah (tanpa login)
src/app/api/           kartu Kas Jumat (PNG) dan ekspor CSV
```

## Catatan

- Jadwal sholat dihitung dari koordinat masjid dengan kriteria Kemenag (Subuh 20°, Isya 18°, ihtiyat 2 menit). Cocokkan dengan jadwal resmi Kemenag setempat sebelum dipakai.
- Kode QRIS di halaman publik masih **contoh**. Isi `masjid.qris_gambar_url` dan `qris_nmid` dengan QRIS resmi sebelum halaman dibagikan.

## Lisensi

[MIT](LICENSE). Bebas dipakai, diubah, dan dibagikan, termasuk untuk masjid lain, selama pemberitahuan hak cipta dan lisensi tetap disertakan.
