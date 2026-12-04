"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type HasilJamaah = { galat?: string } | undefined;

const teks = (f: FormData, k: string) => String(f.get(k) ?? "").trim() || null;

export async function simpanJamaah(_: HasilJamaah, form: FormData): Promise<HasilJamaah> {
  const id = teks(form, "id");
  const nama = teks(form, "nama");
  if (!nama) return { galat: "Isi nama jamaah." };
  const jk = teks(form, "jenis_kelamin");
  const data = {
    nama,
    hp: teks(form, "hp"),
    alamat: teks(form, "alamat"),
    rt_rw: teks(form, "rt_rw"),
    kelurahan: teks(form, "kelurahan"),
    jenis_kelamin: jk === "L" || jk === "P" ? jk : null,
    peran: teks(form, "peran"),
    catatan: teks(form, "catatan"),
    tag: [...new Set(form.getAll("tag").map((t) => String(t).trim()).filter(Boolean))],
  };
  const supabase = await createClient();
  const q = id
    ? supabase.from("jamaah").update(data).eq("id", id).select("id").single()
    : supabase.from("jamaah").insert(data).select("id").single();
  const { data: baris, error } = await q;
  if (error) {
    return { galat: /row-level security|permission denied/i.test(error.message) ? "Hanya Ketua dan Sekretaris yang boleh mengubah data jamaah." : error.message };
  }
  revalidatePath("/jamaah");
  redirect(`/jamaah?id=${baris.id}`);
}

export async function hapusJamaah(form: FormData) {
  const supabase = await createClient();
  await supabase.from("jamaah").delete().eq("id", String(form.get("id")));
  revalidatePath("/jamaah");
  redirect("/jamaah");
}
