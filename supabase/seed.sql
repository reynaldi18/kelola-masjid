-- Data contoh untuk pengembangan lokal (dijalankan oleh `supabase db reset`).
-- Angka Desember 2026 sama dengan desain di folder design/.
-- Akun demo (HANYA untuk lokal), kata sandi semuanya: demo-kelola-masjid
--   ketua@masjid.test       · Ketua DKM (admin)
--   bendahara@masjid.test   · Bendahara
--   sekretaris@masjid.test  · Sekretaris

set session_replication_role = replica; -- lewati trigger validasi saat mengisi data historis

-- ------------------------------------------------------------
-- Masjid
-- ------------------------------------------------------------
insert into public.masjid (id, nama, alamat, kota, lat, lng, batas_persetujuan, deskripsi_publik, qris_nama, qris_nmid)
values (1, 'Masjid Jami'' Al-Ikhlas', 'Kec. Coblong', 'Kota Bandung', -6.8915, 107.6107, 1000000,
        'Laporan kas, jadwal, dan kegiatan masjid diumumkan terbuka oleh pengurus DKM untuk seluruh jamaah.',
        'DKM Al-Ikhlas', '[NMID QRIS MASJID]');

-- ------------------------------------------------------------
-- Akun pengurus (lokal saja)
-- ------------------------------------------------------------
do $$
declare
  r record;
begin
  for r in
    select * from (values
      ('11111111-1111-4111-8111-111111111111'::uuid, 'ketua@masjid.test',      'H. Dadang Suherman', 'Ketua DKM',  'admin'::public.peran_pengurus),
      ('22222222-2222-4222-8222-222222222222'::uuid, 'bendahara@masjid.test',  'Ibu Nurhayati',      'Bendahara',  'bendahara'),
      ('33333333-3333-4333-8333-333333333333'::uuid, 'sekretaris@masjid.test', 'Fajar Nugraha',      'Sekretaris', 'sekretaris')
    ) as v(id, email, nama, jabatan, peran)
  loop
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                            raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                            confirmation_token, recovery_token, email_change, email_change_token_new)
    values ('00000000-0000-0000-0000-000000000000', r.id, 'authenticated', 'authenticated', r.email,
            crypt('demo-kelola-masjid', gen_salt('bf')), now(),
            '{"provider":"email","providers":["email"]}', jsonb_build_object('nama', r.nama), now(), now(), '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), r.id, r.id::text, jsonb_build_object('sub', r.id::text, 'email', r.email, 'email_verified', true),
            'email', now(), now(), now());
    insert into public.pengurus (id, nama, jabatan, peran) values (r.id, r.nama, r.jabatan, r.peran);
  end loop;
end $$;

-- ------------------------------------------------------------
-- Master keuangan
-- ------------------------------------------------------------
insert into public.akun_kas (nama, jenis, urutan) values
  ('Kas Tunai', 'tunai', 1), ('Bank BSI', 'bank', 2), ('QRIS', 'qris', 3);

insert into public.dana (nama, deskripsi, terikat, urutan) values
  ('Operasional', 'Listrik, air, honor, kebersihan', false, 1),
  ('Pembangunan', 'Renovasi & sarana', false, 2),
  ('Zakat', 'Hanya untuk 8 asnaf', true, 3),
  ('Yatim', 'Santunan anak yatim', true, 4);

insert into public.kategori (nama, jenis, ikon, urutan, sistem) values
  ('Infaq Jumat',          'masuk',  'kotak',    1, false),
  ('Infaq harian & QRIS',  'masuk',  'qris',     2, false),
  ('Donasi pembangunan',   'masuk',  'bangunan', 3, false),
  ('Infaq kegiatan (TPA)', 'masuk',  'kegiatan', 4, false),
  ('Zakat mal',            'masuk',  'zakat',    5, false),
  ('Infaq yatim',          'masuk',  'hati',     6, false),
  ('Sewa aula',            'masuk',  'aula',     7, false),
  ('Lainnya',              'masuk',  'lainnya',  9, false),
  ('Saldo awal',           'masuk',  'lainnya', 99, true),
  ('Listrik & Air',        'keluar', 'listrik',  1, false),
  ('Honor',                'keluar', 'orang',    2, false),
  ('Perlengkapan',         'keluar', 'perlengkapan', 3, false),
  ('Kebersihan',           'keluar', 'kebersihan',   4, false),
  ('Renovasi',             'keluar', 'renovasi', 5, false),
  ('Kegiatan',             'keluar', 'kegiatan', 6, false),
  ('Santunan Yatim',       'keluar', 'hati',     7, false),
  ('Penyaluran Zakat',     'keluar', 'zakat',    8, false),
  ('Lainnya',              'keluar', 'lainnya',  9, false);

insert into public.dana_kategori (dana_id, kategori_id)
select d.id, k.id from public.dana d join public.kategori k on k.jenis = 'keluar'
where (d.nama = 'Zakat' and k.nama = 'Penyaluran Zakat') or (d.nama = 'Yatim' and k.nama = 'Santunan Yatim');

-- ------------------------------------------------------------
-- Transaksi
-- ------------------------------------------------------------
create temporary table _t (
  tanggal date, jenis public.jenis_transaksi, nominal bigint, kategori text, dana text, akun text,
  judul text, keterangan text, pihak text, status public.status_transaksi default 'disetujui',
  oleh uuid default '22222222-2222-4222-8222-222222222222', alasan text
);

-- Riwayat Juli–November 2026: Infaq Jumat setiap pekan + transaksi rutin bulanan (Dana Operasional).
insert into _t (tanggal, jenis, nominal, kategori, dana, akun, judul, keterangan)
select f::date, 'masuk', 3200000 + (extract(week from f)::int % 5) * 120000, 'Infaq Jumat', 'Operasional', 'Kas Tunai', 'Infaq Jumat', 'Kotak amal + QRIS'
from generate_series('2026-07-03'::date, '2026-11-20'::date, interval '7 day') f;
insert into _t values ('2026-11-27', 'masuk', 3980000, 'Infaq Jumat', 'Operasional', 'Kas Tunai', 'Infaq Jumat', 'Kotak amal + QRIS', null);

insert into _t (tanggal, jenis, nominal, kategori, dana, akun, judul, keterangan)
select (m + interval '14 day')::date, 'masuk', v.harian, 'Infaq harian & QRIS', 'Operasional', 'QRIS', 'Infaq harian', 'Rekap kotak harian & QRIS'
from generate_series('2026-07-01'::date, '2026-11-01'::date, interval '1 month') m
join (values (7, 3100000), (8, 3900000), (9, 2900000), (10, 4800000), (11, 5200000)) v(bln, harian) on v.bln = extract(month from m);

insert into _t (tanggal, jenis, nominal, kategori, dana, akun, judul, keterangan)
select (m + interval '1 day')::date, 'keluar', x.nominal, x.kategori, 'Operasional', x.akun, x.judul, null
from generate_series('2026-07-01'::date, '2026-11-01'::date, interval '1 month') m
cross join (values
  (3700000, 'Honor', 'Kas Tunai', 'Honor marbot, imam & guru TPA'),
  (1150000, 'Listrik & Air', 'QRIS', 'Listrik & air'),
  (450000, 'Kebersihan', 'Kas Tunai', 'Perlengkapan kebersihan'),
  (2500000, 'Kegiatan', 'Kas Tunai', 'Konsumsi kajian & kegiatan rutin'),
  (1800000, 'Perlengkapan', 'Bank BSI', 'Perawatan gedung & AC'),
  (1700000, 'Lainnya', 'Kas Tunai', 'Bantuan dhuafa & musafir')) x(nominal, kategori, akun, judul);

insert into _t (tanggal, jenis, nominal, kategori, dana, akun, judul, keterangan, pihak) values
  ('2026-07-18', 'keluar', 4800000, 'Kegiatan',     'Operasional', 'Bank BSI',  'Peringatan 1 Muharram', null, null),
  ('2026-08-17', 'keluar', 3600000, 'Kegiatan',     'Operasional', 'Kas Tunai', 'Lomba anak 17 Agustus', null, null),
  ('2026-09-21', 'keluar', 5400000, 'Perlengkapan', 'Operasional', 'Bank BSI',  'Kipas angin serambi (4 unit)', null, 'Toko Elektronik Dago'),
  ('2026-10-12', 'keluar', 6900000, 'Kegiatan',     'Operasional', 'Bank BSI',  'Peringatan Maulid Nabi', null, null),
  ('2026-11-09', 'keluar', 7200000, 'Perlengkapan', 'Operasional', 'Bank BSI',  'Mic & mixer baru', null, 'Toko Musik Cihampelas'),
  ('2026-08-03', 'masuk',  3000000, 'Donasi pembangunan', 'Pembangunan', 'Bank BSI', 'Donasi renovasi atap', null, 'Hamba Allah'),
  ('2026-10-05', 'masuk',  2500000, 'Donasi pembangunan', 'Pembangunan', 'Bank BSI', 'Donasi renovasi atap', null, 'Keluarga H. Sobari'),
  ('2026-09-14', 'keluar', 4200000, 'Renovasi',     'Pembangunan', 'Bank BSI',  'Perbaikan atap bocor', null, 'CV Bangun Jaya'),
  ('2026-08-25', 'masuk',  1800000, 'Zakat mal',    'Zakat', 'Bank BSI', 'Zakat mal', null, 'Hamba Allah'),
  ('2026-10-26', 'keluar', 1500000, 'Penyaluran Zakat', 'Zakat', 'Kas Tunai', 'Penyaluran zakat fakir miskin', null, '5 mustahik'),
  ('2026-09-06', 'masuk',   900000, 'Infaq yatim',  'Yatim', 'Kas Tunai', 'Infaq kotak yatim', null, null),
  ('2026-11-10', 'keluar', 1200000, 'Santunan Yatim', 'Yatim', 'Kas Tunai', 'Santunan 6 anak yatim', null, null);

-- Desember 2026 (sesuai desain)
insert into _t (tanggal, jenis, nominal, kategori, dana, akun, judul, keterangan, pihak, status, oleh, alasan) values
  ('2026-12-01', 'keluar', 1500000, 'Honor',         'Operasional', 'Kas Tunai', 'Honor marbot', 'Desember 2026', null, 'disetujui', default, null),
  ('2026-12-01', 'keluar', 1200000, 'Honor',         'Operasional', 'Kas Tunai', 'Honor imam rawatib', 'Desember 2026', null, 'disetujui', default, null),
  ('2026-12-01', 'keluar',  850000, 'Listrik & Air', 'Operasional', 'QRIS',      'Token listrik', 'PLN prabayar', null, 'disetujui', default, null),
  ('2026-12-01', 'keluar',  310000, 'Listrik & Air', 'Operasional', 'Kas Tunai', 'Tagihan PDAM', 'November 2026', null, 'disetujui', default, null),
  ('2026-12-01', 'masuk',   640000, 'Infaq yatim',   'Yatim',       'Kas Tunai', 'Infaq kotak yatim', null, null, 'disetujui', default, null),
  ('2026-12-01', 'masuk',  2500000, 'Infaq kegiatan (TPA)', 'Operasional', 'Bank BSI', 'Infaq orang tua santri TPA', 'Desember 2026', null, 'disetujui', default, null),
  ('2026-12-02', 'keluar', 1000000, 'Honor',         'Operasional', 'Kas Tunai', 'Honor guru TPA', 'Desember 2026', null, 'disetujui', default, null),
  ('2026-12-02', 'keluar', 1850000, 'Perlengkapan',  'Operasional', 'Bank BSI',  'Mic wireless cadangan', null, 'Toko Musik Cihampelas', 'disetujui', default, null),
  ('2026-12-02', 'keluar',  830000, 'Perlengkapan',  'Operasional', 'Kas Tunai', 'Lampu LED serambi', null, null, 'disetujui', default, null),
  ('2026-12-02', 'masuk',  2500000, 'Donasi pembangunan', 'Pembangunan', 'Bank BSI', 'Donasi renovasi wudhu', null, 'Keluarga Ir. Bambang', 'disetujui', default, null),
  ('2026-12-02', 'keluar',  750000, 'Renovasi',      'Pembangunan', 'Kas Tunai', 'Semen & pasir tempat wudhu', null, 'TB Sinar Coblong', 'disetujui', default, null),
  ('2026-12-02', 'masuk',  1480000, 'Zakat mal',     'Zakat',       'Bank BSI',  'Zakat mal', null, 'Hamba Allah', 'disetujui', default, null),
  ('2026-12-03', 'masuk',  2000000, 'Donasi pembangunan', 'Pembangunan', 'Bank BSI', 'Donasi renovasi wudhu', null, 'Hamba Allah', 'disetujui', default, null),
  ('2026-12-03', 'keluar',  900000, 'Kegiatan',      'Operasional', 'Kas Tunai', 'Konsumsi kajian Ahad', null, null, 'disetujui', default, null),
  ('2026-12-03', 'keluar',  450000, 'Kebersihan',    'Operasional', 'Kas Tunai', 'Sabun, pel & pewangi', null, null, 'disetujui', default, null),
  ('2026-12-03', 'masuk',  5425000, 'Infaq harian & QRIS', 'Operasional', 'QRIS', 'Infaq harian', 'Rekap kotak harian & QRIS 1–3 Des', null, 'disetujui', default, null),
  ('2026-12-03', 'keluar', 1350000, 'Perlengkapan',  'Operasional', 'Kas Tunai', 'Servis sound system', null, 'Bengkel Audio Dago', 'menunggu', default, null),
  ('2026-12-03', 'keluar',  275000, 'Renovasi',      'Pembangunan', 'Kas Tunai', 'Perbaikan keran wudhu', null, null, 'ditolak', default, 'Sudah ditangani relawan, tidak perlu dibeli.'),
  ('2026-12-04', 'keluar', 6200000, 'Perlengkapan',  'Operasional', 'Bank BSI',  'Pembelian karpet', 'Karpet sajadah 3 gulung untuk saf depan', 'Toko Karpet Sajadah Mulia', 'menunggu', default, null);

-- Saldo awal 30 Juni dihitung agar saldo per 1 Desember sama dengan desain.
insert into _t (tanggal, jenis, nominal, kategori, dana, akun, judul, keterangan)
select '2026-06-30', 'masuk',
       target.saldo - coalesce((select sum(case when jenis = 'masuk' then nominal else -nominal end)
                                 from _t where dana = target.dana and tanggal < '2026-12-01' and status = 'disetujui'), 0),
       'Saldo awal', target.dana, 'Bank BSI', 'Saldo awal pembukuan', 'Pindahan dari buku kas'
from (values ('Operasional', 17740000), ('Pembangunan', 48550000), ('Zakat', 6520000), ('Yatim', 5360000)) target(dana, saldo);

insert into public.transaksi (tanggal, jenis, nominal, kategori_id, dana_id, akun_kas_id, judul, keterangan, pihak,
                              status, alasan, dibuat_oleh, diputuskan_oleh, diputuskan_pada, created_at)
select t.tanggal, t.jenis, t.nominal, k.id, d.id, a.id, t.judul, t.keterangan, t.pihak, t.status, t.alasan, t.oleh,
       case when t.status = 'ditolak' or (t.jenis = 'keluar' and t.nominal > 1000000 and t.status = 'disetujui')
            then '11111111-1111-4111-8111-111111111111'::uuid end,
       case when t.status = 'ditolak' or (t.jenis = 'keluar' and t.nominal > 1000000 and t.status = 'disetujui')
            then (t.tanggal + time '19:00') at time zone 'Asia/Jakarta' end,
       (t.tanggal + time '13:00') at time zone 'Asia/Jakarta'
from _t t
join public.kategori k on k.nama = t.kategori and k.jenis = t.jenis
join public.dana d on d.nama = t.dana
join public.akun_kas a on a.nama = t.akun;

-- Infaq Jumat historis (rincian kotak/QRIS) untuk Jumat sebelum Desember
insert into public.infaq_jumat (tanggal, kotak_amal, qris, saksi, transaksi_kotak, dibuat_oleh)
select t.tanggal, round(t.nominal * 0.72 / 1000) * 1000, t.nominal - round(t.nominal * 0.72 / 1000) * 1000,
       array['H. Sobari', 'Fajar'], t.id, '22222222-2222-4222-8222-222222222222'
from public.transaksi t join public.kategori k on k.id = t.kategori_id
where k.nama = 'Infaq Jumat';

-- Infaq Jumat 4 Des 2026: kotak amal Rp3.150.000 (Kas Tunai) + QRIS Rp1.225.000
with ids as (select (select id from public.kategori where nama = 'Infaq Jumat') kat,
                    (select id from public.dana where nama = 'Operasional') dana,
                    (select id from public.akun_kas where nama = 'Kas Tunai') tunai,
                    (select id from public.akun_kas where nama = 'QRIS') qris),
     k as (insert into public.transaksi (tanggal, jenis, nominal, kategori_id, dana_id, akun_kas_id, judul, keterangan, dibuat_oleh, created_at)
           select '2026-12-04', 'masuk', 3150000, kat, dana, tunai, 'Infaq Jumat', 'Kotak amal', '22222222-2222-4222-8222-222222222222', '2026-12-04 12:50+07' from ids returning id),
     q as (insert into public.transaksi (tanggal, jenis, nominal, kategori_id, dana_id, akun_kas_id, judul, keterangan, dibuat_oleh, created_at)
           select '2026-12-04', 'masuk', 1225000, kat, dana, qris, 'Infaq Jumat', 'QRIS', '22222222-2222-4222-8222-222222222222', '2026-12-04 12:50+07' from ids returning id)
insert into public.infaq_jumat (tanggal, kotak_amal, qris, saksi, transaksi_kotak, transaksi_qris, dibuat_oleh)
select '2026-12-04', 3150000, 1225000, array['H. Sobari', 'Fajar'], (select id from k), (select id from q), '22222222-2222-4222-8222-222222222222';

drop table _t;

-- ------------------------------------------------------------
-- Jamaah
-- ------------------------------------------------------------
insert into public.jamaah (nama, hp, alamat, rt_rw, kelurahan, jenis_kelamin, tag, peran, created_at) values
  ('H. Sobari',            '0812-2000-4410', 'Jl. Dago Barat', '03/05', 'Dago',          'L', '{Donatur tetap,Relawan}', 'Penghitung infaq Jumat', '2019-03-01'),
  ('Hj. Euis Rohaeti',     '0813-1000-8821', 'Jl. Sekeloa',    '01/07', 'Sekeloa',       'P', '{Donatur tetap}',         null,                     '2020-06-12'),
  ('Fajar Nugraha',        '0857-2000-1093', 'Jl. Lebakgede',  '04/02', 'Lebakgede',     'L', '{Relawan,Remaja}',        'Muadzin',                '2021-01-20'),
  ('Rizky Pratama',        '0821-4000-5567', 'Jl. Dago',       '02/05', 'Dago',          'L', '{Remaja,Relawan}',        'Muadzin',                '2022-08-01'),
  ('Ir. Bambang Hermawan', '0811-2000-3301', 'Jl. Sadang',     '06/03', 'Sadang Serang', 'L', '{Donatur tetap}',         null,                     '2018-11-11'),
  ('Ustadzah Siti Aminah', '0812-9000-7720', 'Jl. Coblong',    '05/01', 'Coblong',       'P', '{Relawan}',               'Guru TPA',               '2019-07-15'),
  ('Ayu Rahmawati',        '0878-3000-4412', 'Jl. Sekeloa',    '01/07', 'Sekeloa',       'P', '{Remaja}',                null,                     '2023-02-02'),
  ('Agus Setiawan',        '0822-1000-9087', 'Jl. Cipaganti',  '02/04', 'Cipaganti',     'L', '{}',                      null,                     '2026-12-01'),
  ('Ust. Ahmad Fauzi',     '0812-3000-1122', 'Jl. Tubagus Ismail', '01/02', 'Sekeloa',   'L', '{}',                      'Khatib',                 '2017-05-05'),
  ('Ust. Ridwan',          '0813-5000-2233', 'Jl. Dago Pojok', '02/03', 'Dago',          'L', '{}',                      'Imam rawatib',           '2017-05-05');

-- ------------------------------------------------------------
-- Kegiatan, petugas Jumat, pengumuman
-- ------------------------------------------------------------
insert into public.kegiatan (nama, jenis, mulai, ulangi, hari, waktu, tempat, penanggung_jawab, keterangan, publik) values
  ('TPA Al-Ikhlas',       'tpa',   '2026-01-05', 'mingguan', '{1,2,3,4}', '16.00',       'Serambi',        'Ustadzah Siti Aminah', 'Usia 5–12 tahun', true),
  ('Sholat Jumat',        'jumat', '2026-01-02', 'mingguan', '{5}',       '11.42',       'Ruang utama',    'Seksi Peribadatan',    null, true),
  ('Kajian Tafsir',       'kajian','2026-01-04', 'mingguan', '{7}',       'Ba''da Subuh','Ruang utama',    'Ust. Ahmad Fauzi',     'Terbuka untuk umum', true),
  ('Rapat pengurus DKM',  'rapat', '2026-12-05', 'sekali',   '{}',        '19.30',       'Ruang serbaguna','H. Dadang Suherman',   null, true);

insert into public.petugas_jumat (tanggal, khatib, imam, muadzin, status) values
  ('2026-12-04', 'Ust. Ahmad Fauzi',      'Ust. Ridwan',      'Fajar', 'terkonfirmasi'),
  ('2026-12-11', 'Ust. Hendra Gunawan',   'Ust. Ridwan',      'Rizky', 'terkonfirmasi'),
  ('2026-12-18', 'Dr. H. Asep Saepudin',  'Ust. Ahmad Fauzi', 'Fajar', 'terkonfirmasi'),
  ('2026-12-25', 'Ust. Yusuf Maulana',    'Ust. Ridwan',      'Rizky', 'belum');

insert into public.pengumuman (judul, isi, tampil_dari, tampil_sampai, created_at) values
  ('Renovasi tempat wudhu', 'Mulai Senin, 7 Des 2026 tempat wudhu sisi selatan ditutup sementara. Silakan gunakan sisi utara.', '2026-12-03', '2026-12-31', '2026-12-03 09:00+07'),
  ('Terima kasih, jamaah', 'Infaq Jumat hari ini terkumpul Rp4.375.000. Jazakumullahu khairan.', '2026-12-04', '2026-12-10', '2026-12-04 13:00+07');

set session_replication_role = origin;
