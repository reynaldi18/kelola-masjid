-- Kelola Masjid · skema awal (MVP)
-- Satu instalasi = satu masjid. Nominal disimpan dalam rupiah (bigint).

create extension if not exists pgcrypto;

-- ============================================================
-- Tipe
-- ============================================================
create type public.peran_pengurus as enum ('admin', 'bendahara', 'sekretaris', 'seksi');
create type public.jenis_transaksi as enum ('masuk', 'keluar');
create type public.status_transaksi as enum ('disetujui', 'menunggu', 'ditolak', 'dibatalkan');
create type public.jenis_akun as enum ('tunai', 'bank', 'qris');
create type public.ulangi_kegiatan as enum ('sekali', 'harian', 'mingguan', 'bulanan');

-- ============================================================
-- Profil masjid & pengurus
-- ============================================================
create table public.masjid (
  id                 int primary key default 1 check (id = 1),
  nama               text not null,
  alamat             text,
  kota               text,
  lat                double precision not null default -6.9175,
  lng                double precision not null default 107.6191,
  id_simas           text,
  batas_persetujuan  bigint not null default 1000000,
  deskripsi_publik   text,
  qris_nama          text,
  qris_nmid          text,
  qris_gambar_url    text
);

create table public.pengurus (
  id       uuid primary key references auth.users (id) on delete cascade,
  nama     text not null,
  jabatan  text,
  peran    public.peran_pengurus not null default 'seksi',
  hp       text,
  aktif    boolean not null default true
);

-- Peran pengurus yang sedang login (null bila bukan pengurus aktif).
create function public.peran_saya()
returns public.peran_pengurus
language sql stable security definer set search_path = public
as $$
  select peran from public.pengurus where id = auth.uid() and aktif
$$;

-- ============================================================
-- Keuangan
-- ============================================================
create table public.akun_kas (
  id          smallserial primary key,
  nama        text not null unique,
  jenis       public.jenis_akun not null,
  keterangan  text,
  urutan      int not null default 0
);

create table public.dana (
  id         smallserial primary key,
  nama       text not null unique,
  deskripsi  text,
  terikat    boolean not null default false,
  urutan     int not null default 0
);

create table public.kategori (
  id      smallserial primary key,
  nama    text not null,
  jenis   public.jenis_transaksi not null,
  ikon    text not null default 'lainnya',
  urutan  int not null default 0,
  sistem  boolean not null default false, -- kategori internal (mis. saldo awal), tidak ditampilkan di form
  unique (nama, jenis)
);

-- Kategori pengeluaran yang boleh memakai dana terikat.
create table public.dana_kategori (
  dana_id      smallint references public.dana (id) on delete cascade,
  kategori_id  smallint references public.kategori (id) on delete cascade,
  primary key (dana_id, kategori_id)
);

create table public.transaksi (
  id               uuid primary key default gen_random_uuid(),
  tanggal          date not null default (now() at time zone 'Asia/Jakarta')::date,
  jenis            public.jenis_transaksi not null,
  nominal          bigint not null check (nominal > 0),
  kategori_id      smallint not null references public.kategori (id),
  dana_id          smallint not null references public.dana (id),
  akun_kas_id      smallint not null references public.akun_kas (id),
  judul            text not null check (length(trim(judul)) > 0),
  keterangan       text,
  pihak            text,             -- donatur / toko / penerima
  bukti_path       text,             -- path di storage bucket "nota"
  status           public.status_transaksi not null default 'disetujui',
  alasan           text,             -- alasan penolakan / pembatalan
  dibuat_oleh      uuid references public.pengurus (id) default auth.uid(),
  diputuskan_oleh  uuid references public.pengurus (id),
  diputuskan_pada  timestamptz,
  created_at       timestamptz not null default now()
);

create index transaksi_tanggal_idx on public.transaksi (tanggal desc, created_at desc);
create index transaksi_status_idx on public.transaksi (status);

create table public.infaq_jumat (
  tanggal          date primary key,
  kotak_amal       bigint not null default 0 check (kotak_amal >= 0),
  qris             bigint not null default 0 check (qris >= 0),
  saksi            text[] not null default '{}',
  transaksi_kotak  uuid references public.transaksi (id),
  transaksi_qris   uuid references public.transaksi (id),
  dibuat_oleh      uuid references public.pengurus (id) default auth.uid(),
  created_at       timestamptz not null default now(),
  check (kotak_amal + qris > 0)
);

create table public.log_audit (
  id          bigserial primary key,
  tabel       text not null,
  baris_id    text not null,
  aksi        text not null,
  nilai_lama  jsonb,
  nilai_baru  jsonb,
  pengguna    uuid default auth.uid(),
  waktu       timestamptz not null default now()
);

-- Saldo yang sudah disetujui, sampai dengan (dan termasuk) tanggal tertentu.
create function public.saldo_dana_sampai(p_dana smallint, p_sampai date)
returns bigint
language sql stable
as $$
  select coalesce(sum(case when jenis = 'masuk' then nominal else -nominal end), 0)::bigint
  from public.transaksi
  where dana_id = p_dana and status = 'disetujui' and tanggal <= p_sampai
$$;

-- Validasi & penentuan status sebelum transaksi baru disimpan.
create function public.transaksi_sebelum_simpan()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_kat    public.kategori;
  v_dana   public.dana;
  v_batas  bigint;
  v_peran  public.peran_pengurus := public.peran_saya();
  v_saldo  bigint;
begin
  select * into v_kat from kategori where id = new.kategori_id;
  select * into v_dana from dana where id = new.dana_id;
  select batas_persetujuan into v_batas from masjid where id = 1;

  if v_kat.jenis <> new.jenis then
    raise exception 'Kategori "%" bukan untuk uang %.', v_kat.nama, new.jenis;
  end if;

  if new.jenis = 'keluar' and v_dana.terikat and not exists (
    select 1 from dana_kategori where dana_id = new.dana_id and kategori_id = new.kategori_id
  ) then
    raise exception 'Dana % adalah dana terikat dan tidak boleh dipakai untuk %.', v_dana.nama, v_kat.nama;
  end if;

  new.dibuat_oleh := coalesce(auth.uid(), new.dibuat_oleh);
  new.diputuskan_oleh := null;
  new.diputuskan_pada := null;
  new.alasan := null;

  -- Pengeluaran di atas batas menunggu keputusan Ketua (kecuali dicatat oleh Ketua sendiri).
  if new.jenis = 'keluar' and new.nominal > coalesce(v_batas, 1000000) and v_peran is distinct from 'admin' then
    new.status := 'menunggu';
  else
    new.status := 'disetujui';
  end if;

  if new.status = 'disetujui' and new.jenis = 'keluar' then
    v_saldo := saldo_dana_sampai(new.dana_id, 'infinity'::date);
    if v_saldo < new.nominal then
      raise exception 'Saldo Dana % tidak cukup (tersisa Rp%).', v_dana.nama, to_char(v_saldo, 'FM999G999G999G999');
    end if;
  end if;

  return new;
end
$$;

create trigger transaksi_sebelum_simpan
before insert on public.transaksi
for each row execute function public.transaksi_sebelum_simpan();

create function public.catat_audit()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into log_audit (tabel, baris_id, aksi, nilai_lama, nilai_baru)
  values (
    tg_table_name,
    coalesce((to_jsonb(new) ->> 'id'), (to_jsonb(old) ->> 'id'), (to_jsonb(new) ->> 'tanggal')),
    lower(tg_op),
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end
  );
  return coalesce(new, old);
end
$$;

create trigger transaksi_audit after insert or update or delete on public.transaksi
for each row execute function public.catat_audit();
create trigger infaq_jumat_audit after insert or update or delete on public.infaq_jumat
for each row execute function public.catat_audit();

-- Ketua menyetujui / menolak pengeluaran yang menunggu.
create function public.putuskan_transaksi(p_id uuid, p_setuju boolean, p_alasan text default null)
returns public.transaksi
language plpgsql security definer set search_path = public
as $$
declare
  v_t      transaksi;
  v_saldo  bigint;
begin
  if peran_saya() is distinct from 'admin' then
    raise exception 'Hanya Ketua DKM yang bisa memutuskan pengeluaran.';
  end if;

  select * into v_t from transaksi where id = p_id for update;
  if not found or v_t.status <> 'menunggu' then
    raise exception 'Transaksi tidak sedang menunggu persetujuan.';
  end if;

  if p_setuju then
    v_saldo := saldo_dana_sampai(v_t.dana_id, 'infinity'::date);
    if v_saldo < v_t.nominal then
      raise exception 'Saldo dana tidak cukup untuk menyetujui pengeluaran ini.';
    end if;
  elsif coalesce(trim(p_alasan), '') = '' then
    raise exception 'Alasan penolakan wajib diisi.';
  end if;

  update transaksi
     set status = case when p_setuju then 'disetujui'::status_transaksi else 'ditolak'::status_transaksi end,
         alasan = case when p_setuju then null else p_alasan end,
         diputuskan_oleh = auth.uid(),
         diputuskan_pada = now()
   where id = p_id
  returning * into v_t;
  return v_t;
end
$$;

-- Pembatalan (bukan penghapusan): transaksi tetap ada dan tercatat di log audit.
create function public.batalkan_transaksi(p_id uuid, p_alasan text)
returns public.transaksi
language plpgsql security definer set search_path = public
as $$
declare
  v_t transaksi;
begin
  if peran_saya() not in ('admin', 'bendahara') then
    raise exception 'Hanya Bendahara atau Ketua yang bisa membatalkan transaksi.';
  end if;
  if coalesce(trim(p_alasan), '') = '' then
    raise exception 'Alasan pembatalan wajib diisi.';
  end if;

  update transaksi
     set status = 'dibatalkan', alasan = p_alasan,
         diputuskan_oleh = auth.uid(), diputuskan_pada = now()
   where id = p_id and status in ('disetujui', 'menunggu')
  returning * into v_t;

  if not found then
    raise exception 'Transaksi tidak bisa dibatalkan.';
  end if;
  return v_t;
end
$$;

-- Infaq Jumat: kotak amal (Kas Tunai) + QRIS dicatat sekaligus ke Dana Operasional.
create function public.simpan_infaq_jumat(p_tanggal date, p_kotak bigint, p_qris bigint, p_saksi text[] default '{}')
returns public.infaq_jumat
language plpgsql security invoker set search_path = public
as $$
declare
  v_kat    smallint := (select id from kategori where nama = 'Infaq Jumat' and jenis = 'masuk');
  v_dana   smallint := (select id from dana where nama = 'Operasional');
  v_tunai  smallint := (select id from akun_kas where jenis = 'tunai' order by urutan limit 1);
  v_qris   smallint := (select id from akun_kas where jenis = 'qris' order by urutan limit 1);
  v_row    infaq_jumat;
  v_tk     uuid;
  v_tq     uuid;
begin
  if extract(isodow from p_tanggal) <> 5 then
    raise exception 'Tanggal Infaq Jumat harus hari Jumat.';
  end if;
  if exists (select 1 from infaq_jumat where tanggal = p_tanggal) then
    raise exception 'Infaq Jumat tanggal ini sudah dicatat.';
  end if;

  if coalesce(p_kotak, 0) > 0 then
    insert into transaksi (tanggal, jenis, nominal, kategori_id, dana_id, akun_kas_id, judul, keterangan)
    values (p_tanggal, 'masuk', p_kotak, v_kat, v_dana, v_tunai, 'Infaq Jumat', 'Kotak amal')
    returning id into v_tk;
  end if;
  if coalesce(p_qris, 0) > 0 then
    insert into transaksi (tanggal, jenis, nominal, kategori_id, dana_id, akun_kas_id, judul, keterangan)
    values (p_tanggal, 'masuk', p_qris, v_kat, v_dana, v_qris, 'Infaq Jumat', 'QRIS')
    returning id into v_tq;
  end if;

  insert into infaq_jumat (tanggal, kotak_amal, qris, saksi, transaksi_kotak, transaksi_qris)
  values (p_tanggal, coalesce(p_kotak, 0), coalesce(p_qris, 0), coalesce(p_saksi, '{}'), v_tk, v_tq)
  returning * into v_row;
  return v_row;
end
$$;

-- Urungkan Infaq Jumat: kedua transaksinya dibatalkan, catatan infaq dihapus agar bisa diisi ulang.
create function public.urungkan_infaq_jumat(p_tanggal date)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_row infaq_jumat;
begin
  if peran_saya() not in ('admin', 'bendahara') then
    raise exception 'Hanya Bendahara atau Ketua yang bisa mengurungkan Infaq Jumat.';
  end if;
  select * into v_row from infaq_jumat where tanggal = p_tanggal;
  if not found then
    raise exception 'Infaq Jumat tanggal ini tidak ditemukan.';
  end if;
  update transaksi set status = 'dibatalkan', alasan = 'Infaq Jumat diurungkan',
         diputuskan_oleh = auth.uid(), diputuskan_pada = now()
   where id in (v_row.transaksi_kotak, v_row.transaksi_qris);
  delete from infaq_jumat where tanggal = p_tanggal;
end
$$;

-- Ringkasan per dana untuk satu periode (yang disetujui saja).
create function public.ringkasan_periode(p_dari date, p_sampai date)
returns table (dana_id smallint, nama text, deskripsi text, terikat boolean, urutan int,
               saldo_awal bigint, masuk bigint, keluar bigint, saldo_akhir bigint)
language sql stable security invoker set search_path = public
as $$
  select d.id, d.nama, d.deskripsi, d.terikat, d.urutan,
         coalesce(sum(case when t.tanggal < p_dari then (case when t.jenis = 'masuk' then t.nominal else -t.nominal end) end), 0)::bigint,
         coalesce(sum(t.nominal) filter (where t.jenis = 'masuk' and t.tanggal between p_dari and p_sampai), 0)::bigint,
         coalesce(sum(t.nominal) filter (where t.jenis = 'keluar' and t.tanggal between p_dari and p_sampai), 0)::bigint,
         coalesce(sum(case when t.tanggal <= p_sampai then (case when t.jenis = 'masuk' then t.nominal else -t.nominal end) end), 0)::bigint
  from dana d
  left join transaksi t on t.dana_id = d.id and t.status = 'disetujui'
  group by d.id
  order by d.urutan, d.id
$$;

create function public.rekap_kategori(p_dari date, p_sampai date)
returns table (jenis public.jenis_transaksi, kategori text, total bigint)
language sql stable security invoker set search_path = public
as $$
  select t.jenis, k.nama, sum(t.nominal)::bigint
  from transaksi t join kategori k on k.id = t.kategori_id
  where t.status = 'disetujui' and t.tanggal between p_dari and p_sampai and not k.sistem
  group by t.jenis, k.nama
  order by t.jenis, sum(t.nominal) desc
$$;

create function public.tren_bulanan(p_sampai date, p_bulan int default 6)
returns table (bulan date, masuk bigint, keluar bigint)
language sql stable security invoker set search_path = public
as $$
  with b as (
    select generate_series(date_trunc('month', p_sampai) - make_interval(months => p_bulan - 1),
                           date_trunc('month', p_sampai), interval '1 month')::date as bulan
  )
  select b.bulan,
         coalesce(sum(t.nominal) filter (where t.jenis = 'masuk'), 0)::bigint,
         coalesce(sum(t.nominal) filter (where t.jenis = 'keluar'), 0)::bigint
  from b
  left join transaksi t
    on date_trunc('month', t.tanggal) = b.bulan and t.status = 'disetujui'
   and t.kategori_id not in (select id from kategori where sistem)
  group by b.bulan
  order by b.bulan
$$;

-- ============================================================
-- Jamaah, kegiatan, petugas, pengumuman
-- ============================================================
create table public.jamaah (
  id             uuid primary key default gen_random_uuid(),
  nama           text not null,
  hp             text,
  alamat         text,
  rt_rw          text,
  kelurahan      text,
  jenis_kelamin  text check (jenis_kelamin in ('L', 'P')),
  tag            text[] not null default '{}',
  peran          text,
  catatan        text,
  created_at     timestamptz not null default now()
);

create table public.kegiatan (
  id                uuid primary key default gen_random_uuid(),
  nama              text not null,
  jenis             text not null default 'kajian', -- kajian, tpa, jumat, rapat, phbi, lainnya
  mulai             date not null default (now() at time zone 'Asia/Jakarta')::date,
  selesai           date,
  ulangi            public.ulangi_kegiatan not null default 'sekali',
  hari              smallint[] not null default '{}', -- 1 = Senin … 7 = Ahad (untuk mingguan)
  waktu             text not null,                    -- "16.00", "Ba'da Subuh"
  tempat            text,
  penanggung_jawab  text,
  keterangan        text,
  publik            boolean not null default true,
  created_at        timestamptz not null default now()
);

create type public.status_petugas as enum ('terkonfirmasi', 'belum');

create table public.petugas_jumat (
  tanggal  date primary key check (extract(isodow from tanggal) = 5),
  khatib   text,
  imam     text,
  muadzin  text,
  status   public.status_petugas not null default 'belum',
  catatan  text
);

create table public.pengumuman (
  id             uuid primary key default gen_random_uuid(),
  judul          text not null,
  isi            text not null,
  tampil_dari    date not null default (now() at time zone 'Asia/Jakarta')::date,
  tampil_sampai  date,
  created_at     timestamptz not null default now()
);

-- ============================================================
-- Data publik (tanpa login)
-- ============================================================
create function public.ringkasan_publik()
returns jsonb
language sql stable security definer set search_path = public
as $$
  with hari_ini as (select (now() at time zone 'Asia/Jakarta')::date as d),
       r as (select * from ringkasan_periode(date_trunc('month', (select d from hari_ini))::date, (select d from hari_ini)))
  select jsonb_build_object(
    'masuk',  (select coalesce(sum(masuk), 0) from r),
    'keluar', (select coalesce(sum(keluar), 0) from r),
    'saldo',  (select coalesce(sum(saldo_akhir), 0) from r),
    'dana',   (select coalesce(jsonb_agg(jsonb_build_object('nama', nama, 'terikat', terikat, 'saldo', saldo_akhir) order by urutan), '[]') from r),
    'diperbarui', (select max(created_at) from transaksi where status = 'disetujui')
  )
$$;

-- ============================================================
-- Row Level Security
-- ============================================================
alter table public.masjid enable row level security;
alter table public.pengurus enable row level security;
alter table public.akun_kas enable row level security;
alter table public.dana enable row level security;
alter table public.kategori enable row level security;
alter table public.dana_kategori enable row level security;
alter table public.transaksi enable row level security;
alter table public.infaq_jumat enable row level security;
alter table public.log_audit enable row level security;
alter table public.jamaah enable row level security;
alter table public.kegiatan enable row level security;
alter table public.petugas_jumat enable row level security;
alter table public.pengumuman enable row level security;

-- Profil masjid: publik boleh baca, hanya Ketua mengubah.
create policy "masjid dibaca semua" on public.masjid for select using (true);
create policy "masjid diubah admin" on public.masjid for update using (peran_saya() = 'admin');

-- Pengurus
create policy "pengurus dibaca pengurus" on public.pengurus for select using (peran_saya() is not null);
create policy "pengurus dikelola admin" on public.pengurus for all using (peran_saya() = 'admin') with check (peran_saya() = 'admin');

-- Master data keuangan
create policy "akun kas dibaca pengurus" on public.akun_kas for select using (peran_saya() is not null);
create policy "akun kas dikelola admin" on public.akun_kas for all using (peran_saya() = 'admin') with check (peran_saya() = 'admin');
create policy "dana dibaca pengurus" on public.dana for select using (peran_saya() is not null);
create policy "dana dikelola admin" on public.dana for all using (peran_saya() = 'admin') with check (peran_saya() = 'admin');
create policy "kategori dibaca pengurus" on public.kategori for select using (peran_saya() is not null);
create policy "kategori dikelola admin" on public.kategori for all using (peran_saya() in ('admin', 'bendahara')) with check (peran_saya() in ('admin', 'bendahara'));
create policy "dana_kategori dibaca pengurus" on public.dana_kategori for select using (peran_saya() is not null);
create policy "dana_kategori dikelola admin" on public.dana_kategori for all using (peran_saya() = 'admin') with check (peran_saya() = 'admin');

-- Transaksi: semua pengurus melihat, hanya Bendahara/Ketua mencatat.
-- Tidak ada policy update/delete: perubahan status hanya lewat fungsi putuskan/batalkan.
create policy "transaksi dibaca pengurus" on public.transaksi for select using (peran_saya() is not null);
create policy "transaksi dicatat bendahara" on public.transaksi for insert with check (peran_saya() in ('admin', 'bendahara'));
create policy "infaq dibaca pengurus" on public.infaq_jumat for select using (peran_saya() is not null);
create policy "infaq dicatat bendahara" on public.infaq_jumat for insert with check (peran_saya() in ('admin', 'bendahara'));
create policy "audit dibaca admin" on public.log_audit for select using (peran_saya() = 'admin');

-- Jamaah: data pribadi, tidak pernah publik.
create policy "jamaah dibaca pengurus" on public.jamaah for select using (peran_saya() is not null);
create policy "jamaah dikelola sekretaris" on public.jamaah for all
  using (peran_saya() in ('admin', 'sekretaris')) with check (peran_saya() in ('admin', 'sekretaris'));

-- Kegiatan, petugas, pengumuman: publik membaca yang ditandai publik.
create policy "kegiatan publik dibaca semua" on public.kegiatan for select using (publik or peran_saya() is not null);
create policy "kegiatan dikelola" on public.kegiatan for all
  using (peran_saya() in ('admin', 'sekretaris', 'seksi')) with check (peran_saya() in ('admin', 'sekretaris', 'seksi'));
create policy "petugas dibaca semua" on public.petugas_jumat for select using (true);
create policy "petugas dikelola" on public.petugas_jumat for all
  using (peran_saya() in ('admin', 'sekretaris')) with check (peran_saya() in ('admin', 'sekretaris'));
create policy "pengumuman dibaca semua" on public.pengumuman for select using (true);
create policy "pengumuman dikelola" on public.pengumuman for all
  using (peran_saya() in ('admin', 'sekretaris')) with check (peran_saya() in ('admin', 'sekretaris'));

-- Fungsi
revoke execute on function public.putuskan_transaksi, public.batalkan_transaksi, public.urungkan_infaq_jumat,
  public.simpan_infaq_jumat, public.ringkasan_periode, public.rekap_kategori, public.tren_bulanan,
  public.saldo_dana_sampai from anon, public;
grant execute on function public.putuskan_transaksi, public.batalkan_transaksi, public.urungkan_infaq_jumat,
  public.simpan_infaq_jumat, public.ringkasan_periode, public.rekap_kategori, public.tren_bulanan,
  public.saldo_dana_sampai to authenticated;
grant execute on function public.ringkasan_publik to anon, authenticated;

-- ============================================================
-- Storage: foto nota (privat)
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('nota', 'nota', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf'])
on conflict (id) do nothing;

create policy "nota dibaca pengurus" on storage.objects for select
  using (bucket_id = 'nota' and public.peran_saya() is not null);
create policy "nota diunggah bendahara" on storage.objects for insert
  with check (bucket_id = 'nota' and public.peran_saya() in ('admin', 'bendahara'));
