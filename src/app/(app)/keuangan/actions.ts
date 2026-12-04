"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type HasilAksi = { galat?: string } | undefined;

function pesan(e: { message: string } | null | undefined) {
  if (!e) return "Terjadi kesalahan. Coba lagi.";
  if (/row-level security|permission denied/i.test(e.message)) return "Peran Anda tidak diizinkan melakukan ini.";
  return e.message;
}

function segarkan() {
  revalidatePath("/", "layout");
}

export async function catatTransaksi(_: HasilAksi, form: FormData): Promise<HasilAksi> {
  const jenis = form.get("jenis") === "masuk" ? "masuk" : "keluar";
  const nominal = Number(String(form.get("nominal") ?? "").replace(/\D/g, ""));
  const kategori = Number(form.get("kategori"));
  const dana = Number(form.get("dana"));
  const akun = Number(form.get("akun"));
  const tanggal = String(form.get("tanggal") ?? "");
  let judul = String(form.get("judul") ?? "").trim();
  const keterangan = String(form.get("keterangan") ?? "").trim() || null;
  const pihak = String(form.get("pihak") ?? "").trim() || null;
  const nota = form.get("nota");

  if (!nominal || nominal <= 0) return { galat: "Nominal harus diisi." };
  if (!kategori || !dana || !akun) return { galat: "Pilih kategori, dana, dan akun kas." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return { galat: "Tanggal tidak valid." };

  const supabase = await createClient();
  if (!judul) {
    // Judul boleh kosong: pakai nama kategori.
    const { data: kat } = await supabase.from("kategori").select("nama").eq("id", kategori).single();
    judul = kat?.nama ?? "Transaksi";
  }
  const { data: masjid } = await supabase.from("masjid").select("batas_persetujuan").eq("id", 1).single();
  const adaNota = nota instanceof File && nota.size > 0;
  if (jenis === "keluar" && nominal > Number(masjid?.batas_persetujuan ?? 1_000_000) && !adaNota) {
    return { galat: "Foto nota wajib untuk pengeluaran di atas batas persetujuan." };
  }

  let bukti_path: string | null = null;
  if (adaNota) {
    if (nota.size > 5 * 1024 * 1024) return { galat: "Foto nota maksimal 5 MB." };
    const ext = (nota.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
    bukti_path = `${tanggal.slice(0, 7)}/${crypto.randomUUID()}.${ext}`;
    const up = await supabase.storage.from("nota").upload(bukti_path, nota, { contentType: nota.type || undefined });
    if (up.error) return { galat: `Foto nota gagal diunggah: ${pesan(up.error)}` };
  }

  const { data, error } = await supabase
    .from("transaksi")
    .insert({ jenis, nominal, kategori_id: kategori, dana_id: dana, akun_kas_id: akun, tanggal, judul, keterangan, pihak, bukti_path })
    .select("id")
    .single();
  if (error) {
    if (bukti_path) await supabase.storage.from("nota").remove([bukti_path]);
    return { galat: pesan(error) };
  }
  segarkan();
  redirect(`/keuangan/${data.id}?baru=1`);
}

export async function simpanInfaqJumat(_: HasilAksi, form: FormData): Promise<HasilAksi> {
  const tanggal = String(form.get("tanggal") ?? "");
  const kotak = Number(String(form.get("kotak") ?? "").replace(/\D/g, "")) || 0;
  const qris = Number(String(form.get("qris") ?? "").replace(/\D/g, "")) || 0;
  const saksi = form.getAll("saksi").map(String).map((s) => s.trim()).filter(Boolean);
  if (kotak + qris <= 0) return { galat: "Isi nominal kotak amal atau QRIS." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("simpan_infaq_jumat", { p_tanggal: tanggal, p_kotak: kotak, p_qris: qris, p_saksi: saksi });
  if (error) return { galat: pesan(error) };
  segarkan();
  redirect(`/keuangan/infaq-jumat/${tanggal}?baru=1`);
}

export async function urungkanInfaqJumat(form: FormData) {
  const tanggal = String(form.get("tanggal"));
  const supabase = await createClient();
  const { error } = await supabase.rpc("urungkan_infaq_jumat", { p_tanggal: tanggal });
  if (error) redirect(`/keuangan/infaq-jumat/${tanggal}?galat=${encodeURIComponent(pesan(error))}`);
  segarkan();
  redirect(`/keuangan/infaq-jumat?tanggal=${tanggal}&diurungkan=1`);
}

export async function putuskan(_: HasilAksi, form: FormData): Promise<HasilAksi> {
  const id = String(form.get("id"));
  const setuju = form.get("keputusan") === "setuju";
  const alasan = [form.getAll("alasan").map(String).join(", "), String(form.get("catatan") ?? "").trim()]
    .filter(Boolean)
    .join(". ");
  const supabase = await createClient();
  const { error } = await supabase.rpc("putuskan_transaksi", { p_id: id, p_setuju: setuju, p_alasan: alasan || null });
  if (error) return { galat: pesan(error) };
  segarkan();
  const { data: berikut } = await supabase.from("transaksi").select("id").eq("status", "menunggu")
    .order("created_at").limit(1).maybeSingle();
  redirect(berikut ? `/keuangan/${berikut.id}?diputuskan=${setuju ? "setuju" : "tolak"}` : `/keuangan/${id}?diputuskan=${setuju ? "setuju" : "tolak"}`);
}

export async function batalkan(_: HasilAksi, form: FormData): Promise<HasilAksi> {
  const id = String(form.get("id"));
  const alasan = String(form.get("alasan") ?? "").trim();
  if (!alasan) return { galat: "Tulis alasan pembatalan." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("batalkan_transaksi", { p_id: id, p_alasan: alasan });
  if (error) return { galat: pesan(error) };
  segarkan();
  redirect(`/keuangan/${id}`);
}
