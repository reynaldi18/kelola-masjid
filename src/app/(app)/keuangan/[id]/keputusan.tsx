"use client";

import { useActionState, useState } from "react";
import { batalkan, putuskan } from "../actions";
import { Ikon } from "@/components/ikon";
import { Peringatan, tombol } from "@/components/ui";

const ALASAN = ["Nota kurang jelas", "Harga perlu dibandingkan", "Bahas di rapat pengurus", "Pakai dana lain"];

export function PanelKeputusan({ id }: { id: string }) {
  const [state, action, pending] = useActionState(putuskan, undefined);
  const [tolak, setTolak] = useState(false);

  return (
    <form action={action} className="tanpa-cetak flex flex-col gap-3">
      <input type="hidden" name="id" value={id} />
      {tolak && (
        <div className="rounded-2xl border-[1.5px] border-[#E2B3A4] bg-kartu p-4">
          <div className="text-lg font-extrabold">Alasan penolakan</div>
          <p className="text-sm text-redup">Alasan akan terlihat oleh Bendahara.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {ALASAN.map((a) => (
              <label key={a} className="flex h-11 cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-garis bg-white px-4 text-[15px] font-bold has-checked:border-keluar has-checked:bg-keluar-muda has-checked:text-keluar">
                <input type="checkbox" name="alasan" value={a} className="sr-only" />
                {a}
              </label>
            ))}
          </div>
          <label className="mt-3 flex flex-col gap-1.5">
            <span className="text-[15px] font-extrabold">Catatan</span>
            <textarea name="catatan" rows={2} className="rounded-[14px] border-[1.5px] border-garis bg-white px-4 py-3" />
          </label>
        </div>
      )}
      {state?.galat && <Peringatan jenis="bahaya" judul="Gagal">{state.galat}</Peringatan>}
      <div className="grid grid-cols-2 gap-3">
        {tolak ? (
          <>
            <button type="button" className={tombol.garis} onClick={() => setTolak(false)}>Batal</button>
            <button name="keputusan" value="tolak" className={`${tombol.utama} bg-keluar hover:bg-keluar-gelap`} disabled={pending}>
              Kirim penolakan
            </button>
          </>
        ) : (
          <>
            <button type="button" className={tombol.bahaya} onClick={() => setTolak(true)}>
              <Ikon nama="x" ukuran={20} tebal={2.6} />
              Tolak
            </button>
            <button name="keputusan" value="setuju" className={tombol.utama} disabled={pending}>
              <Ikon nama="cek" ukuran={22} tebal={2.6} />
              {pending ? "Menyimpan…" : "Setujui"}
            </button>
          </>
        )}
      </div>
    </form>
  );
}

export function PanelBatal({ id }: { id: string }) {
  const [state, action, pending] = useActionState(batalkan, undefined);
  const [buka, setBuka] = useState(false);
  if (!buka)
    return (
      <button type="button" onClick={() => setBuka(true)} className="tanpa-cetak flex min-h-11 items-center justify-center gap-2 font-bold text-keluar">
        <Ikon nama="x" ukuran={18} tebal={2.4} />
        Batalkan transaksi ini
      </button>
    );
  return (
    <form action={action} className="tanpa-cetak flex flex-col gap-3 rounded-2xl border border-garis bg-kartu p-4">
      <input type="hidden" name="id" value={id} />
      <p className="text-[15px]">
        Transaksi tidak dihapus. Statusnya menjadi <b>Dibatalkan</b>, tidak dihitung di saldo, dan tetap tercatat di log audit.
      </p>
      <label className="flex flex-col gap-1.5">
        <span className="text-[15px] font-extrabold">Alasan pembatalan</span>
        <input name="alasan" required className="h-12 rounded-xl border-[1.5px] border-garis bg-white px-3" placeholder="mis. Salah input nominal" />
      </label>
      {state?.galat && <Peringatan jenis="bahaya" judul="Gagal">{state.galat}</Peringatan>}
      <div className="grid grid-cols-2 gap-3">
        <button type="button" className={tombol.garis} onClick={() => setBuka(false)}>Kembali</button>
        <button className={tombol.bahaya} disabled={pending}>Batalkan</button>
      </div>
    </form>
  );
}
