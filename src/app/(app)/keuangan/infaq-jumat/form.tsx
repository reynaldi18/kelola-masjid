"use client";

import { useActionState, useState } from "react";
import { simpanInfaqJumat } from "../actions";
import { Ikon } from "@/components/ikon";
import { Peringatan, tombol } from "@/components/ui";
import { angka, inisial, rp } from "@/lib/format";

function InputRupiah({ name, label, sub, onUbah }: { name: string; label: string; sub: string; onUbah: (n: number) => void }) {
  const [n, setN] = useState(0);
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[17px] font-extrabold">{label}</span>
      <span className="text-sm text-redup">{sub}</span>
      <span className="flex h-16 items-center gap-1.5 rounded-[14px] border-2 border-garis bg-white px-4 focus-within:border-hijau">
        <span className="text-2xl font-extrabold text-redup">Rp</span>
        <input
          name={name} inputMode="numeric" autoComplete="off" placeholder="0"
          value={n ? angka(n) : ""}
          onChange={(e) => {
            const v = Math.min(Number(e.target.value.replace(/\D/g, "")) || 0, 9_999_999_999);
            setN(v);
            onUbah(v);
          }}
          className="angka w-full min-w-0 bg-transparent text-[28px] font-extrabold outline-none"
        />
      </span>
    </label>
  );
}

export function FormInfaq({ tanggal, jumatLalu, saksiAwal }: { tanggal: string; jumatLalu?: { tanggal: string; total: number }; saksiAwal: string[] }) {
  const [state, action, pending] = useActionState(simpanInfaqJumat, undefined);
  const [kotak, setKotak] = useState(0);
  const [qris, setQris] = useState(0);
  const [saksi, setSaksi] = useState<string[]>(saksiAwal);
  const [baru, setBaru] = useState("");
  const total = kotak + qris;

  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="tanggal" value={tanggal} />
      {saksi.map((s) => <input key={s} type="hidden" name="saksi" value={s} />)}

      <InputRupiah name="kotak" label="Kotak amal" sub="Uang tunai hasil hitung kotak · masuk ke Kas Tunai" onUbah={setKotak} />
      <InputRupiah name="qris" label="QRIS" sub="Lihat mutasi QRIS hari ini di aplikasi bank" onUbah={setQris} />

      <div className="rounded-2xl bg-hijau p-4 text-white">
        <div className="text-sm text-hijau-pucat">Total Infaq Jumat · dihitung otomatis</div>
        <div className="angka text-[34px] font-extrabold" aria-live="polite">+{rp(total)}</div>
        {jumatLalu && (
          <div className="text-sm text-hijau-pucat">Jumat lalu ({jumatLalu.tanggal}): {rp(jumatLalu.total)}</div>
        )}
      </div>

      <fieldset>
        <legend className="mb-2 text-[15px] font-extrabold">Dihitung & disaksikan oleh</legend>
        <div className="flex flex-wrap gap-2">
          {saksi.map((s) => (
            <span key={s} className="flex h-11 items-center gap-2 rounded-full border-[1.5px] border-garis bg-kartu pr-1 pl-1.5 font-bold">
              <span className="flex size-8 items-center justify-center rounded-full bg-emas-muda text-xs font-extrabold text-hijau">{inisial(s)}</span>
              {s}
              <button type="button" aria-label={`Hapus ${s}`} onClick={() => setSaksi(saksi.filter((x) => x !== s))} className="flex size-9 items-center justify-center rounded-full hover:bg-garis-muda">
                <Ikon nama="x" ukuran={16} tebal={2.4} />
              </button>
            </span>
          ))}
        </div>
        <div className="mt-2 flex gap-2">
          <input
            value={baru} onChange={(e) => setBaru(e.target.value)} placeholder="Nama saksi" aria-label="Nama saksi"
            className="h-12 min-w-0 flex-1 rounded-xl border-[1.5px] border-garis bg-white px-3"
          />
          <button
            type="button"
            onClick={() => { const v = baru.trim(); if (v && !saksi.includes(v)) setSaksi([...saksi, v]); setBaru(""); }}
            className="flex h-12 items-center gap-1 rounded-xl border-[1.5px] border-hijau px-4 font-bold text-hijau"
          >
            <Ikon nama="plus" ukuran={18} tebal={2.4} /> Tambah
          </button>
        </div>
      </fieldset>

      {state?.galat && <Peringatan jenis="bahaya" judul="Belum tersimpan">{state.galat}</Peringatan>}

      <button className={tombol.utama} disabled={pending || total <= 0}>
        <Ikon nama="cek" ukuran={22} tebal={2.6} />
        {pending ? "Menyimpan…" : "Simpan Infaq Jumat"}
      </button>
    </form>
  );
}
