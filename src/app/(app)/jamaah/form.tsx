"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { simpanJamaah } from "./actions";
import { Peringatan, tombol } from "@/components/ui";
import type { Jamaah } from "@/lib/data";

const input = "h-12 w-full rounded-xl border-[1.5px] border-garis bg-white px-3 text-base";
const label = "text-[15px] font-extrabold";

export function FormJamaah({ j, tagTersedia }: { j?: Jamaah; tagTersedia: string[] }) {
  const [state, action, pending] = useActionState(simpanJamaah, undefined);
  const [tag, setTag] = useState<string[]>(j?.tag ?? []);
  const [baru, setBaru] = useState("");
  const semuaTag = [...new Set([...tagTersedia, ...tag])];
  const tambahTag = () => {
    const v = baru.trim();
    if (v && !tag.includes(v)) setTag([...tag, v]);
    setBaru("");
  };

  return (
    <form action={action} className="flex flex-col gap-4">
      {j && <input type="hidden" name="id" value={j.id} />}
      {tag.map((t) => <input key={t} type="hidden" name="tag" value={t} />)}
      <label className="flex flex-col gap-1.5">
        <span className={label}>Nama lengkap</span>
        <input name="nama" required defaultValue={j?.nama} className={input} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5">
          <span className={label}>Nomor HP</span>
          <input name="hp" type="tel" inputMode="tel" defaultValue={j?.hp ?? ""} className={input} placeholder="08xx-xxxx-xxxx" />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={label}>Jenis kelamin</span>
          <select name="jenis_kelamin" defaultValue={j?.jenis_kelamin ?? ""} className={input}>
            <option value="">—</option>
            <option value="L">Laki-laki</option>
            <option value="P">Perempuan</option>
          </select>
        </label>
      </div>
      <label className="flex flex-col gap-1.5">
        <span className={label}>Alamat</span>
        <input name="alamat" defaultValue={j?.alamat ?? ""} className={input} placeholder="Jl. …" />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5">
          <span className={label}>RT/RW</span>
          <input name="rt_rw" defaultValue={j?.rt_rw ?? ""} className={input} placeholder="03/05" />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={label}>Kelurahan</span>
          <input name="kelurahan" defaultValue={j?.kelurahan ?? ""} className={input} />
        </label>
      </div>
      <fieldset>
        <legend className={`${label} mb-2`}>Tag</legend>
        <div className="flex flex-wrap gap-2">
          {semuaTag.map((t) => (
            <button
              key={t} type="button" aria-pressed={tag.includes(t)}
              onClick={() => setTag(tag.includes(t) ? tag.filter((x) => x !== t) : [...tag, t])}
              className="flex h-11 items-center rounded-full border-[1.5px] border-garis bg-white px-4 text-[15px] font-bold aria-pressed:border-hijau aria-pressed:bg-hijau aria-pressed:text-white"
            >
              {t}
            </button>
          ))}
        </div>
        <div className="mt-2 flex gap-2">
          <input
            value={baru} onChange={(e) => setBaru(e.target.value)} placeholder="Tag baru" aria-label="Tag baru"
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); tambahTag(); } }}
            className={`${input} flex-1`}
          />
          <button type="button" onClick={tambahTag} className="h-12 rounded-xl border-[1.5px] border-hijau px-4 font-bold text-hijau">Tambah</button>
        </div>
      </fieldset>
      <label className="flex flex-col gap-1.5">
        <span className={label}>Peran</span>
        <input name="peran" defaultValue={j?.peran ?? ""} className={input} placeholder="mis. Muadzin, Guru TPA" />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className={label}>Catatan</span>
        <textarea name="catatan" rows={2} defaultValue={j?.catatan ?? ""} className="rounded-xl border-[1.5px] border-garis bg-white px-3 py-2.5" />
      </label>
      {state?.galat && <Peringatan jenis="bahaya" judul="Belum tersimpan">{state.galat}</Peringatan>}
      <div className="flex gap-2">
        <button className={`${tombol.utama} flex-1`} disabled={pending}>{pending ? "Menyimpan…" : j ? "Simpan perubahan" : "Simpan jamaah"}</button>
        <Link href={j ? `/jamaah?id=${j.id}` : "/jamaah"} className={tombol.garis}>Batal</Link>
      </div>
    </form>
  );
}
