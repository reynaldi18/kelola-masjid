"use client";

import { useActionState, useMemo, useState } from "react";
import Link from "next/link";
import { catatTransaksi } from "../actions";
import { Ikon } from "@/components/ikon";
import { Badge, Peringatan, tombol } from "@/components/ui";
import { angka, hijriahPendek, rp } from "@/lib/format";
import type { AkunKas, Kategori } from "@/lib/data";

type DanaSaldo = { id: number; nama: string; terikat: boolean; saldo: number };

const CEPAT = [50_000, 100_000, 500_000, 1_000_000];
const TOMBOL = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "000", "0", "hapus"];

export function FormCatat({
  kategori, dana, akun, danaKategori, batas, hariIni,
}: {
  kategori: Kategori[]; dana: DanaSaldo[]; akun: AkunKas[];
  danaKategori: { dana_id: number; kategori_id: number }[]; batas: number; hariIni: string;
}) {
  const [state, action, pending] = useActionState(catatTransaksi, undefined);
  const [langkah, setLangkah] = useState<1 | 2>(1);
  const [jenis, setJenis] = useState<"masuk" | "keluar">("keluar");
  const [nominal, setNominal] = useState(0);
  const [katId, setKatId] = useState<number | null>(null);
  const [danaId, setDanaId] = useState<number>(dana.find((d) => !d.terikat)?.id ?? dana[0]?.id);
  const [akunId, setAkunId] = useState<number>(akun[0]?.id);
  const [tanggal, setTanggal] = useState(hariIni);
  const [namaFile, setNamaFile] = useState<string | null>(null);

  const kategoriJenis = kategori.filter((k) => k.jenis === jenis);
  const danaDipilih = dana.find((d) => d.id === danaId);
  const katDipilih = kategori.find((k) => k.id === katId);
  const perluSetuju = jenis === "keluar" && nominal > batas;
  const danaOperasional = dana.find((d) => !d.terikat);

  const terikatTidakSesuai = useMemo(() => {
    if (jenis !== "keluar" || !danaDipilih?.terikat || !katId) return false;
    return !danaKategori.some((x) => x.dana_id === danaDipilih.id && x.kategori_id === katId);
  }, [jenis, danaDipilih, katId, danaKategori]);
  const saldoKurang = jenis === "keluar" && !perluSetuju && danaDipilih && danaDipilih.saldo < nominal;

  function tekan(t: string) {
    setNominal((n) => {
      if (t === "hapus") return Math.floor(n / 10);
      const s = String(n === 0 ? "" : n) + t;
      return Math.min(Number(s), 9_999_999_999);
    });
  }

  const tanda = jenis === "masuk" ? "+" : "−";
  const warna = jenis === "masuk" ? "text-masuk" : "text-keluar";

  return (
    <form action={action} className="mx-auto flex max-w-xl flex-col gap-5 px-4 pt-4 lg:px-0">
      <input type="hidden" name="jenis" value={jenis} />
      <input type="hidden" name="nominal" value={nominal} />
      <input type="hidden" name="kategori" value={katId ?? ""} />
      <input type="hidden" name="dana" value={danaId ?? ""} />
      <input type="hidden" name="akun" value={akunId ?? ""} />

      <p className="text-sm font-bold text-redup">Langkah {langkah} dari 2</p>

      {langkah === 1 ? (
        <>
          <div role="radiogroup" aria-label="Jenis transaksi" className="grid grid-cols-2 gap-1.5 rounded-[18px] bg-garis-muda p-1.5">
            {(["masuk", "keluar"] as const).map((j) => {
              const a = jenis === j;
              return (
                <button
                  key={j} type="button" role="radio" aria-checked={a}
                  onClick={() => { setJenis(j); setKatId(null); }}
                  className={`flex h-[52px] items-center justify-center gap-2 rounded-[14px] text-base font-extrabold ${a ? (j === "masuk" ? "bg-masuk text-white" : "bg-keluar text-white") : "text-redup"}`}
                >
                  <Ikon nama={j} ukuran={20} tebal={2.4} />
                  {j === "masuk" ? "Uang Masuk" : "Uang Keluar"}
                </button>
              );
            })}
          </div>

          <div>
            <div className="mb-2 text-[15px] font-extrabold">Nominal {jenis === "masuk" ? "Uang Masuk" : "Uang Keluar"}</div>
            <div className="flex h-20 items-center gap-1.5 rounded-[14px] border-2 border-hijau bg-white px-4" aria-live="polite">
              <span className={`text-[30px] font-extrabold ${nominal ? warna : "text-redup"}`}>{nominal ? tanda : ""}Rp</span>
              <span className={`angka text-[34px] font-extrabold ${nominal ? warna : "text-garis"}`}>{nominal ? angka(nominal) : "0"}</span>
            </div>
            {perluSetuju && (
              <div className="mt-2">
                <Badge jenis="menunggu" label="Perlu persetujuan Ketua" />
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {CEPAT.map((c) => (
              <button key={c} type="button" onClick={() => setNominal(c)} className="h-11 rounded-full border-[1.5px] border-garis bg-kartu px-4 text-[15px] font-bold">
                {rp(c)}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {TOMBOL.map((t) => (
              <button
                key={t} type="button" onClick={() => tekan(t)}
                aria-label={t === "hapus" ? "Hapus satu angka" : t}
                className="flex h-16 items-center justify-center rounded-2xl border border-garis bg-kartu text-[26px] font-extrabold active:bg-hijau-muda"
              >
                {t === "hapus" ? <Ikon nama="kiri" ukuran={28} tebal={2.2} /> : t}
              </button>
            ))}
          </div>

          <button type="button" className={tombol.utama} disabled={!nominal} onClick={() => setLangkah(2)}>
            Lanjut isi rincian
            <Ikon nama="kanan" ukuran={22} tebal={2.4} />
          </button>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between rounded-2xl border border-garis bg-kartu p-4">
            <div>
              <div className="text-sm font-bold text-redup">{jenis === "masuk" ? "Uang Masuk" : "Uang Keluar"}</div>
              <div className={`angka text-[26px] font-extrabold ${warna}`}>{tanda}{rp(nominal)}</div>
            </div>
            <button type="button" onClick={() => setLangkah(1)} className="h-11 rounded-xl px-3 font-bold text-hijau hover:bg-hijau-muda">
              Ubah
            </button>
          </div>

          <fieldset>
            <legend className="mb-2 text-[15px] font-extrabold">Kategori</legend>
            <div className="flex flex-wrap gap-2">
              {kategoriJenis.map((k) => {
                const a = katId === k.id;
                return (
                  <button
                    key={k.id} type="button" aria-pressed={a} onClick={() => setKatId(k.id)}
                    className={`inline-flex h-[46px] items-center gap-2 rounded-full border-[1.5px] pr-4 pl-3 text-[15px] font-bold ${a ? "border-hijau bg-hijau text-white" : "border-garis bg-kartu"}`}
                  >
                    <Ikon nama={k.ikon} ukuran={20} tebal={2} />
                    {k.nama}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-[15px] font-extrabold">{jenis === "masuk" ? "Masuk ke Dana" : "Ambil dari Dana"}</legend>
            <div className="grid grid-cols-2 gap-2">
              {dana.map((d) => {
                const a = danaId === d.id;
                return (
                  <button
                    key={d.id} type="button" aria-pressed={a} onClick={() => setDanaId(d.id)}
                    className={`flex flex-col items-start rounded-2xl border-[1.5px] p-3 text-left ${a ? "border-hijau bg-hijau-muda" : "border-garis bg-white"}`}
                  >
                    <span className="flex items-center gap-1.5 font-bold">
                      {d.nama} {d.terikat && <Badge jenis="terikat" kecil />}
                    </span>
                    <span className="angka text-[13px] text-redup">Saldo {rp(d.saldo)}</span>
                  </button>
                );
              })}
            </div>
            {terikatTidakSesuai && danaDipilih && (
              <div className="mt-3 flex flex-col gap-2">
                <Peringatan jenis="bahaya" judul={`Dana ${danaDipilih.nama} adalah dana terikat`}>
                  hanya untuk peruntukannya, bukan untuk {katDipilih?.nama ?? "kategori ini"}.
                </Peringatan>
                {danaOperasional && (
                  <button type="button" onClick={() => setDanaId(danaOperasional.id)} className={tombol.garis}>
                    Pakai Dana {danaOperasional.nama}
                  </button>
                )}
              </div>
            )}
            {saldoKurang && danaDipilih && (
              <div className="mt-3">
                <Peringatan jenis="bahaya" judul="Saldo tidak cukup">Saldo Dana {danaDipilih.nama} tinggal {rp(danaDipilih.saldo)}.</Peringatan>
              </div>
            )}
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-[15px] font-extrabold">Akun Kas</legend>
            <div className="grid grid-cols-3 gap-1.5 rounded-[18px] bg-garis-muda p-1.5">
              {akun.map((a) => (
                <button
                  key={a.id} type="button" aria-pressed={akunId === a.id} onClick={() => setAkunId(a.id)}
                  className={`h-12 rounded-[14px] text-[15px] font-extrabold ${akunId === a.id ? "bg-white text-hijau shadow-sm" : "text-redup"}`}
                >
                  {a.nama}
                </button>
              ))}
            </div>
          </fieldset>

          <label className="flex flex-col gap-1.5">
            <span className="text-[15px] font-extrabold">Tanggal</span>
            <div className="flex items-center gap-3">
              <input
                type="date" name="tanggal" value={tanggal} max={hariIni} onChange={(e) => setTanggal(e.target.value)} required
                className="h-14 flex-1 rounded-[14px] border-[1.5px] border-garis bg-white px-4 text-[17px]"
              />
              <span className="text-sm text-redup">{tanggal && hijriahPendek(tanggal)}</span>
            </div>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[15px] font-extrabold">Judul <span className="font-semibold text-redup">(opsional)</span></span>
            <input
              name="judul"
              placeholder={katDipilih ? `Kosongkan untuk memakai "${katDipilih.nama}"` : jenis === "masuk" ? "mis. Donasi renovasi wudhu" : "mis. Pembelian karpet"}
              className="h-14 rounded-[14px] border-[1.5px] border-garis bg-white px-4 text-[17px]"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[15px] font-extrabold">{jenis === "masuk" ? "Dari (opsional)" : "Dibayar ke (opsional)"}</span>
            <input
              name="pihak" placeholder={jenis === "masuk" ? "Nama donatur atau Hamba Allah" : "Nama toko / penerima"}
              className="h-14 rounded-[14px] border-[1.5px] border-garis bg-white px-4 text-[17px]"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[15px] font-extrabold">Keterangan (opsional)</span>
            <textarea name="keterangan" rows={2} className="rounded-[14px] border-[1.5px] border-garis bg-white px-4 py-3 text-[17px]" />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[15px] font-extrabold">
              Foto nota {jenis === "keluar" && `(wajib untuk > ${rp(batas)})`}
            </span>
            <span className="flex h-14 cursor-pointer items-center gap-2 rounded-[14px] border-[1.5px] border-dashed border-garis bg-white px-4 font-bold text-hijau">
              <Ikon nama="foto" ukuran={22} />
              {namaFile ?? "Tambah foto"}
              <input
                type="file" name="nota" accept="image/*,application/pdf" capture="environment" className="sr-only"
                required={perluSetuju} onChange={(e) => setNamaFile(e.target.files?.[0]?.name ?? null)}
              />
            </span>
          </label>

          {perluSetuju && (
            <Peringatan judul="Perlu persetujuan Ketua">
              Pengeluaran di atas {rp(batas)} dikirim ke Ketua DKM dulu. Saldo baru berkurang setelah disetujui.
            </Peringatan>
          )}

          {state?.galat && <Peringatan jenis="bahaya" judul="Belum tersimpan">{state.galat}</Peringatan>}

          <button className={tombol.utama} disabled={pending || !katId || terikatTidakSesuai}>
            <Ikon nama="cek" ukuran={22} tebal={2.6} />
            {pending ? "Menyimpan…" : perluSetuju ? "Kirim ke Ketua" : "Simpan transaksi"}
          </button>
          <Link href="/keuangan" className="flex min-h-11 items-center justify-center font-bold text-redup">Batal</Link>
        </>
      )}
    </form>
  );
}
