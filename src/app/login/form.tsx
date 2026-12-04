"use client";

import { useActionState } from "react";
import { masuk } from "./actions";
import { tombol } from "@/components/ui";

export function FormMasuk({ lanjut, galatAwal }: { lanjut: string; galatAwal?: string }) {
  const [state, action, pending] = useActionState(masuk, galatAwal ? { galat: galatAwal } : undefined);
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="lanjut" value={lanjut} />
      <label className="flex flex-col gap-1.5">
        <span className="text-[15px] font-extrabold">Email</span>
        <input
          name="email" type="email" autoComplete="email" required
          className="h-14 rounded-[14px] border-[1.5px] border-garis bg-white px-4 text-[17px] focus:border-hijau focus:outline-none"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-[15px] font-extrabold">Kata sandi</span>
        <input
          name="sandi" type="password" autoComplete="current-password" required
          className="h-14 rounded-[14px] border-[1.5px] border-garis bg-white px-4 text-[17px] focus:border-hijau focus:outline-none"
        />
      </label>
      {state?.galat && (
        <p role="alert" className="rounded-xl bg-keluar-muda px-3.5 py-3 text-[15px] font-semibold text-keluar-gelap">
          {state.galat}
        </p>
      )}
      <button className={`${tombol.utama} mt-1`} disabled={pending}>
        {pending ? "Memeriksa…" : "Masuk"}
      </button>
    </form>
  );
}
