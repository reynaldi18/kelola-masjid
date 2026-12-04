import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import { akhirBulan, awalBulan, geserHari, hariIni } from "./format";

export type Peran = "admin" | "bendahara" | "sekretaris" | "seksi";
export type Jenis = "masuk" | "keluar";
export type Status = "disetujui" | "menunggu" | "ditolak" | "dibatalkan";

export type Masjid = {
  nama: string; alamat: string | null; kota: string | null; lat: number; lng: number;
  batas_persetujuan: number; deskripsi_publik: string | null; qris_nama: string | null;
  qris_nmid: string | null; qris_gambar_url: string | null;
};
export type Pengurus = { id: string; nama: string; jabatan: string | null; peran: Peran };
export type Dana = { id: number; nama: string; deskripsi: string | null; terikat: boolean; urutan: number };
export type Kategori = { id: number; nama: string; jenis: Jenis; ikon: string; sistem: boolean };
export type AkunKas = { id: number; nama: string; jenis: "tunai" | "bank" | "qris" };
export type Transaksi = {
  id: string; tanggal: string; jenis: Jenis; nominal: number; judul: string; keterangan: string | null;
  pihak: string | null; bukti_path: string | null; status: Status; alasan: string | null; created_at: string;
  diputuskan_pada: string | null;
  kategori: { id: number; nama: string; ikon: string };
  dana: { id: number; nama: string; terikat: boolean };
  akun: { id: number; nama: string };
  pembuat: { nama: string; jabatan: string | null } | null;
  pemutus: { nama: string; jabatan: string | null } | null;
};
export type RingkasanDana = {
  dana_id: number; nama: string; deskripsi: string | null; terikat: boolean;
  saldo_awal: number; masuk: number; keluar: number; saldo_akhir: number;
};
export type InfaqJumat = { tanggal: string; kotak_amal: number; qris: number; saksi: string[]; created_at: string };
export type Kegiatan = {
  id: string; nama: string; jenis: string; mulai: string; selesai: string | null;
  ulangi: "sekali" | "harian" | "mingguan" | "bulanan"; hari: number[]; waktu: string;
  tempat: string | null; penanggung_jawab: string | null; keterangan: string | null; publik: boolean;
};
export type PetugasJumat = { tanggal: string; khatib: string | null; imam: string | null; muadzin: string | null; status: "terkonfirmasi" | "belum" };
export type Jamaah = {
  id: string; nama: string; hp: string | null; alamat: string | null; rt_rw: string | null; kelurahan: string | null;
  jenis_kelamin: "L" | "P" | null; tag: string[]; peran: string | null; catatan: string | null; created_at: string;
};
export type Pengumuman = { id: string; judul: string; isi: string; tampil_dari: string; tampil_sampai: string | null; created_at: string };

const SELECT_TRANSAKSI = `id, tanggal, jenis, nominal, judul, keterangan, pihak, bukti_path, status, alasan, created_at, diputuskan_pada,
  kategori:kategori_id (id, nama, ikon), dana:dana_id (id, nama, terikat), akun:akun_kas_id (id, nama),
  pembuat:dibuat_oleh (nama, jabatan), pemutus:diputuskan_oleh (nama, jabatan)`;

function cek<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

/** Pengurus yang sedang login. Mengarahkan ke /login bila belum masuk. */
export const pengurusSaya = cache(async (): Promise<Pengurus> => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data } = await supabase.from("pengurus").select("id, nama, jabatan, peran").eq("id", user.id).eq("aktif", true).maybeSingle();
  if (!data) redirect("/login?galat=bukan-pengurus");
  return data as Pengurus;
});

export const ambilMasjid = cache(async (): Promise<Masjid> => {
  const supabase = await createClient();
  return cek(await supabase.from("masjid").select("*").eq("id", 1).single()) as Masjid;
});

export async function ambilMaster() {
  const supabase = await createClient();
  const [dana, kategori, akun] = await Promise.all([
    supabase.from("dana").select("id, nama, deskripsi, terikat, urutan").order("urutan"),
    supabase.from("kategori").select("id, nama, jenis, ikon, sistem").eq("sistem", false).order("urutan"),
    supabase.from("akun_kas").select("id, nama, jenis").order("urutan"),
  ]);
  const danaKategori = cek(await supabase.from("dana_kategori").select("dana_id, kategori_id")) as { dana_id: number; kategori_id: number }[];
  return {
    dana: cek(dana) as Dana[],
    kategori: cek(kategori) as Kategori[],
    akun: cek(akun) as AkunKas[],
    danaKategori,
  };
}

export async function ringkasanPeriode(dari: string, sampai: string): Promise<RingkasanDana[]> {
  const supabase = await createClient();
  const data = cek(await supabase.rpc("ringkasan_periode", { p_dari: dari, p_sampai: sampai })) as RingkasanDana[];
  return data.map((d) => ({ ...d, saldo_awal: Number(d.saldo_awal), masuk: Number(d.masuk), keluar: Number(d.keluar), saldo_akhir: Number(d.saldo_akhir) }));
}

export async function rekapKategori(dari: string, sampai: string) {
  const supabase = await createClient();
  const data = cek(await supabase.rpc("rekap_kategori", { p_dari: dari, p_sampai: sampai })) as { jenis: Jenis; kategori: string; total: number }[];
  return data.map((d) => ({ ...d, total: Number(d.total) }));
}

export async function trenBulanan(sampai: string, bulan = 6) {
  const supabase = await createClient();
  const data = cek(await supabase.rpc("tren_bulanan", { p_sampai: sampai, p_bulan: bulan })) as { bulan: string; masuk: number; keluar: number }[];
  return data.map((d) => ({ bulan: d.bulan, masuk: Number(d.masuk), keluar: Number(d.keluar) }));
}

export type FilterTransaksi = {
  dari?: string; sampai?: string; jenis?: Jenis; status?: Status; dana?: number; kategori?: number; akun?: number; batas?: number;
};

export async function daftarTransaksi(f: FilterTransaksi = {}): Promise<Transaksi[]> {
  const supabase = await createClient();
  let q = supabase.from("transaksi").select(SELECT_TRANSAKSI)
    .neq("status", "dibatalkan")
    .order("tanggal", { ascending: false }).order("created_at", { ascending: false });
  if (f.dari) q = q.gte("tanggal", f.dari);
  if (f.sampai) q = q.lte("tanggal", f.sampai);
  if (f.jenis) q = q.eq("jenis", f.jenis);
  if (f.status) q = q.eq("status", f.status);
  if (f.dana) q = q.eq("dana_id", f.dana);
  if (f.kategori) q = q.eq("kategori_id", f.kategori);
  if (f.akun) q = q.eq("akun_kas_id", f.akun);
  if (f.batas) q = q.limit(f.batas);
  const data = cek(await q) as unknown as Transaksi[];
  return data.map((t) => ({ ...t, nominal: Number(t.nominal) }));
}

export async function ambilTransaksi(id: string): Promise<Transaksi | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("transaksi").select(SELECT_TRANSAKSI).eq("id", id).maybeSingle();
  if (!data) return null;
  const t = data as unknown as Transaksi;
  return { ...t, nominal: Number(t.nominal) };
}

export async function urlBukti(path: string | null): Promise<string | null> {
  if (!path) return null;
  const supabase = await createClient();
  const { data } = await supabase.storage.from("nota").createSignedUrl(path, 60 * 10);
  return data?.signedUrl ?? null;
}

export async function infaqJumatTerakhir(sampai = hariIni(), jumlah = 1): Promise<InfaqJumat[]> {
  const supabase = await createClient();
  const data = cek(await supabase.from("infaq_jumat").select("tanggal, kotak_amal, qris, saksi, created_at")
    .lte("tanggal", sampai).order("tanggal", { ascending: false }).limit(jumlah)) as InfaqJumat[];
  return data.map((i) => ({ ...i, kotak_amal: Number(i.kotak_amal), qris: Number(i.qris) }));
}

export async function ambilInfaqJumat(tanggal: string): Promise<InfaqJumat | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("infaq_jumat").select("tanggal, kotak_amal, qris, saksi, created_at").eq("tanggal", tanggal).maybeSingle();
  if (!data) return null;
  return { ...data, kotak_amal: Number(data.kotak_amal), qris: Number(data.qris) } as InfaqJumat;
}

/** Data Kartu Laporan Kas Jumat: infaq hari itu + arus kas 7 hari terakhir. */
export async function dataKasJumat(tanggal: string) {
  const infaq = await ambilInfaqJumat(tanggal);
  const dariPekan = geserHari(tanggal, -6);
  const [pekan, saldoLalu] = await Promise.all([
    ringkasanPeriode(dariPekan, tanggal),
    ringkasanPeriode(geserHari(tanggal, -7), geserHari(tanggal, -7)),
  ]);
  const jumlah = (xs: RingkasanDana[], k: keyof RingkasanDana) => xs.reduce((s, x) => s + Number(x[k]), 0);
  return {
    tanggal,
    infaq,
    dariPekan,
    saldoJumatLalu: jumlah(saldoLalu, "saldo_akhir"),
    masukPekan: jumlah(pekan, "masuk"),
    keluarPekan: jumlah(pekan, "keluar"),
    saldoKini: jumlah(pekan, "saldo_akhir"),
    dana: pekan.map((d) => ({ nama: d.nama, saldo: d.saldo_akhir })),
  };
}

export async function jumlahMenunggu() {
  const supabase = await createClient();
  const data = cek(await supabase.from("transaksi").select("nominal").eq("status", "menunggu")) as { nominal: number }[];
  return { jumlah: data.length, total: data.reduce((s, t) => s + Number(t.nominal), 0) };
}

export async function daftarKegiatan(): Promise<Kegiatan[]> {
  const supabase = await createClient();
  return cek(await supabase.from("kegiatan").select("*").order("created_at")) as Kegiatan[];
}

export async function petugasJumat(dari: string, jumlah = 4): Promise<PetugasJumat[]> {
  const supabase = await createClient();
  return cek(await supabase.from("petugas_jumat").select("*").gte("tanggal", dari).order("tanggal").limit(jumlah)) as PetugasJumat[];
}

export async function pengumumanAktif(tanggal = hariIni()): Promise<Pengumuman[]> {
  const supabase = await createClient();
  return cek(await supabase.from("pengumuman").select("*").lte("tampil_dari", tanggal)
    .or(`tampil_sampai.is.null,tampil_sampai.gte.${tanggal}`).order("created_at", { ascending: false })) as Pengumuman[];
}

export function periodeBulan(iso = hariIni()) {
  return { dari: awalBulan(iso), sampai: akhirBulan(iso) };
}
