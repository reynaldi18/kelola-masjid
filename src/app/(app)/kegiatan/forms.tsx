"use client";

import { useActionState, useState } from "react";
import { simpanPetugas, tambahKegiatan, tambahPengumuman } from "./actions";
import { Peringatan, tombol } from "@/components/ui";
import { NAMA_HARI_SINGKAT } from "@/lib/kegiatan";

const input = "h-12 rounded-xl border-[1.5px] border-garis bg-white px-3 text-base";
const label = "text-[15px] font-extrabold";

function Hasil({ s }: { s: { galat?: string; ok?: string } | undefined }) {
  if (s?.galat) return <Peringatan jenis="bahaya" judul="Belum tersimpan">{s.galat}</Peringatan>;
  if (s?.ok) return <p role="status" className="rounded-xl bg-hijau-muda px-3.5 py-3 font-bold text-hijau">{s.ok}</p>;
  return null;
}

export function FormKegiatan({ hariIni }: { hariIni: string }) {
  const [state, action, pending] = useActionState(tambahKegiatan, undefined);
  const [ulangi, setUlangi] = useState("mingguan");
  const [waktu, setWaktu] = useState("jam");
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className={label}>Nama kegiatan</span>
        <input name="nama" required className={input} placeholder="mis. Kajian Fiqih Muslimah" />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5">
          <span className={label}>Jenis</span>
          <select name="jenis" className={input} defaultValue="kajian">
            <option value="kajian">Kajian</option>
            <option value="tpa">TPA</option>
            <option value="rapat">Rapat</option>
            <option value="phbi">PHBI</option>
            <option value="lainnya">Lainnya</option>
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={label}>Mulai</span>
          <input type="date" name="mulai" defaultValue={hariIni} required className={input} />
        </label>
      </div>
      <fieldset>
        <legend className={`${label} mb-2`}>Ulangi</legend>
        <div className="grid grid-cols-4 gap-1.5 rounded-[18px] bg-garis-muda p-1.5">
          {[["sekali", "Sekali"], ["mingguan", "Mingguan"], ["bulanan", "Bulanan"], ["harian", "Harian"]].map(([v, l]) => (
            <label key={v} className="flex h-11 cursor-pointer items-center justify-center rounded-[14px] text-sm font-extrabold text-redup has-checked:bg-white has-checked:text-hijau has-checked:shadow-sm">
              <input type="radio" name="ulangi" value={v} checked={ulangi === v} onChange={() => setUlangi(v)} className="sr-only" />
              {l}
            </label>
          ))}
        </div>
        {ulangi === "mingguan" && (
          <div className="mt-2 grid grid-cols-7 gap-1">
            {NAMA_HARI_SINGKAT.map((h, i) => (
              <label key={h} className="flex h-11 cursor-pointer items-center justify-center rounded-xl border-[1.5px] border-garis bg-white text-sm font-bold has-checked:border-hijau has-checked:bg-hijau has-checked:text-white">
                <input type="checkbox" name="hari" value={i + 1} className="sr-only" />
                {h}
              </label>
            ))}
          </div>
        )}
      </fieldset>
      <fieldset>
        <legend className={`${label} mb-2`}>Waktu</legend>
        <div className="flex flex-wrap gap-2">
          {[["jam", "Jam"], ["Ba'da Subuh", "Ba'da Subuh"], ["Ba'da Maghrib", "Ba'da Maghrib"], ["Ba'da Isya", "Ba'da Isya"]].map(([v, l]) => (
            <label key={v} className="flex h-11 cursor-pointer items-center rounded-full border-[1.5px] border-garis bg-white px-4 text-[15px] font-bold has-checked:border-hijau has-checked:bg-hijau has-checked:text-white">
              <input type="radio" name="waktu_pilihan" value={v} checked={waktu === v} onChange={() => setWaktu(v)} className="sr-only" />
              {l}
            </label>
          ))}
        </div>
        {waktu === "jam" && <input type="time" name="jam" defaultValue="16:00" aria-label="Jam" className={`${input} mt-2 w-40`} />}
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5">
          <span className={label}>Tempat</span>
          <input name="tempat" className={input} placeholder="Ruang utama" />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={label}>Penanggung jawab</span>
          <input name="pj" className={input} />
        </label>
      </div>
      <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-garis bg-white p-3.5">
        <input type="checkbox" name="publik" defaultChecked className="mt-1 size-5 accent-hijau" />
        <span>
          <span className="block font-bold">Tampilkan di halaman publik</span>
          <span className="block text-sm text-redup">Jamaah bisa melihat jadwal ini</span>
        </span>
      </label>
      <Hasil s={state} />
      <button className={tombol.utama} disabled={pending}>{pending ? "Menyimpan…" : "Simpan kegiatan"}</button>
    </form>
  );
}

export function BarisPetugas({
  tanggal, label: lbl, khatib, imam, muadzin, status, bisaUbah,
}: {
  tanggal: string; label: React.ReactNode; khatib: string | null; imam: string | null; muadzin: string | null;
  status: "terkonfirmasi" | "belum"; bisaUbah: boolean;
}) {
  const [state, action, pending] = useActionState(simpanPetugas, undefined);
  const [ubah, setUbah] = useState(false);
  if (!ubah) {
    return (
      <tr className="border-t border-garis-muda align-top">
        <td className="py-3 pr-3 font-bold">{lbl}</td>
        <td className="py-3 pr-3">{khatib ?? "—"}</td>
        <td className="py-3 pr-3">{imam ?? "—"}</td>
        <td className="py-3 pr-3">{muadzin ?? "—"}</td>
        <td className="py-3 pr-3">
          <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[13px] font-bold whitespace-nowrap ${status === "terkonfirmasi" ? "bg-masuk-muda text-masuk" : "bg-tunggu-muda text-tunggu"}`}>
            {status === "terkonfirmasi" ? "Terkonfirmasi" : !khatib ? "Belum diisi" : "Belum konfirmasi"}
          </span>
          {state?.ok && <span className="ml-2 text-sm text-hijau">✓</span>}
        </td>
        <td className="py-3">
          {bisaUbah && (
            <button type="button" onClick={() => setUbah(true)} className="h-10 rounded-xl px-3 font-bold text-hijau hover:bg-hijau-muda">Ubah</button>
          )}
        </td>
      </tr>
    );
  }
  return (
    <tr className="border-t border-garis-muda">
      <td colSpan={6} className="py-3">
        <form action={async (f) => { await action(f); setUbah(false); }} className="grid gap-2 sm:grid-cols-[auto_1fr_1fr_1fr_auto_auto] sm:items-center">
          <input type="hidden" name="tanggal" value={tanggal} />
          <span className="font-bold">{lbl}</span>
          <input name="khatib" defaultValue={khatib ?? ""} placeholder="Khatib" aria-label="Khatib" className={input} />
          <input name="imam" defaultValue={imam ?? ""} placeholder="Imam" aria-label="Imam" className={input} />
          <input name="muadzin" defaultValue={muadzin ?? ""} placeholder="Muadzin" aria-label="Muadzin" className={input} />
          <select name="status" defaultValue={status} aria-label="Status" className={input}>
            <option value="terkonfirmasi">Terkonfirmasi</option>
            <option value="belum">Belum konfirmasi</option>
          </select>
          <button className="h-12 rounded-xl bg-hijau px-4 font-extrabold text-white" disabled={pending}>Simpan</button>
        </form>
        {state?.galat && <p className="mt-2 text-sm font-bold text-keluar">{state.galat}</p>}
      </td>
    </tr>
  );
}

export function FormPengumuman({ hariIni }: { hariIni: string }) {
  const [state, action, pending] = useActionState(tambahPengumuman, undefined);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input name="judul" required placeholder="Judul pengumuman" aria-label="Judul pengumuman" className={input} />
      <textarea name="isi" required rows={3} placeholder="Isi pengumuman" aria-label="Isi pengumuman" className="rounded-xl border-[1.5px] border-garis bg-white px-3 py-2.5" />
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-bold">Tampil dari</span>
          <input type="date" name="dari" defaultValue={hariIni} className={input} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-bold">Sampai (opsional)</span>
          <input type="date" name="sampai" className={input} />
        </label>
      </div>
      <Hasil s={state} />
      <button className={tombol.kecil} disabled={pending}>Umumkan</button>
    </form>
  );
}
