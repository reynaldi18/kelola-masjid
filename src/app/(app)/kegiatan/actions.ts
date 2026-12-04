"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type HasilAksi = { galat?: string; ok?: string } | undefined;

function pesan(e: { message: string }) {
  return /row-level security|permission denied/i.test(e.message) ? "Peran Anda tidak diizinkan melakukan ini." : e.message;
}

export async function tambahKegiatan(_: HasilAksi, form: FormData): Promise<HasilAksi> {
  const nama = String(form.get("nama") ?? "").trim();
  const ulangi = String(form.get("ulangi") ?? "sekali");
  const hari = form.getAll("hari").map(Number).filter((n) => n >= 1 && n <= 7);
  const waktu = String(form.get("waktu_pilihan") ?? "") === "jam" ? String(form.get("jam") ?? "").replace(":", ".") : String(form.get("waktu_pilihan") ?? "");
  const mulai = String(form.get("mulai") ?? "");
  if (!nama) return { galat: "Isi nama kegiatan." };
  if (!waktu) return { galat: "Pilih waktu kegiatan." };
  if (ulangi === "mingguan" && !hari.length) return { galat: "Pilih minimal satu hari untuk kegiatan mingguan." };

  const supabase = await createClient();
  const { error } = await supabase.from("kegiatan").insert({
    nama, ulangi, hari, waktu, mulai,
    jenis: String(form.get("jenis") ?? "lainnya"),
    tempat: String(form.get("tempat") ?? "").trim() || null,
    penanggung_jawab: String(form.get("pj") ?? "").trim() || null,
    publik: form.get("publik") === "on",
  });
  if (error) return { galat: pesan(error) };
  revalidatePath("/", "layout");
  return { ok: `Kegiatan "${nama}" tersimpan.` };
}

export async function hapusKegiatan(form: FormData) {
  const supabase = await createClient();
  await supabase.from("kegiatan").delete().eq("id", String(form.get("id")));
  revalidatePath("/", "layout");
}

export async function simpanPetugas(_: HasilAksi, form: FormData): Promise<HasilAksi> {
  const tanggal = String(form.get("tanggal"));
  const supabase = await createClient();
  const { error } = await supabase.from("petugas_jumat").upsert({
    tanggal,
    khatib: String(form.get("khatib") ?? "").trim() || null,
    imam: String(form.get("imam") ?? "").trim() || null,
    muadzin: String(form.get("muadzin") ?? "").trim() || null,
    status: form.get("status") === "terkonfirmasi" ? "terkonfirmasi" : "belum",
  });
  if (error) return { galat: pesan(error) };
  revalidatePath("/", "layout");
  return { ok: "Petugas tersimpan." };
}

export async function tambahPengumuman(_: HasilAksi, form: FormData): Promise<HasilAksi> {
  const judul = String(form.get("judul") ?? "").trim();
  const isi = String(form.get("isi") ?? "").trim();
  if (!judul || !isi) return { galat: "Isi judul dan isi pengumuman." };
  const supabase = await createClient();
  const { error } = await supabase.from("pengumuman").insert({
    judul, isi,
    tampil_dari: String(form.get("dari")),
    tampil_sampai: String(form.get("sampai") ?? "") || null,
  });
  if (error) return { galat: pesan(error) };
  revalidatePath("/", "layout");
  return { ok: "Pengumuman tayang di halaman jamaah." };
}

export async function hapusPengumuman(form: FormData) {
  const supabase = await createClient();
  await supabase.from("pengumuman").delete().eq("id", String(form.get("id")));
  revalidatePath("/", "layout");
}
