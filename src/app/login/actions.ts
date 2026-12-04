"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function masuk(_: { galat?: string } | undefined, form: FormData) {
  const email = String(form.get("email") ?? "").trim();
  const sandi = String(form.get("sandi") ?? "");
  const lanjut = String(form.get("lanjut") ?? "/beranda");
  if (!email || !sandi) return { galat: "Isi email dan kata sandi." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password: sandi });
  if (error) return { galat: "Email atau kata sandi salah." };

  redirect(lanjut.startsWith("/") && !lanjut.startsWith("//") ? lanjut : "/beranda");
}
