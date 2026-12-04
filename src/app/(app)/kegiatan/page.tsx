import Link from "next/link";
import { BarisPetugas, FormKegiatan, FormPengumuman } from "./forms";
import { hapusKegiatan, hapusPengumuman } from "./actions";
import { Ikon } from "@/components/ikon";
import { KepalaHalaman } from "@/components/kepala";
import { TombolHapus } from "@/components/tombol-hapus";
import { Kartu, LabelKecil } from "@/components/ui";
import { daftarKegiatan, pengumumanAktif, pengurusSaya, petugasJumat, type Kegiatan } from "@/lib/data";
import {
  akhirBulan, awalBulan, bulanTahun, geserHari, hariHijriah, hariIni, hariKe, keDate, tgl, tglPanjang, tglPendek,
} from "@/lib/format";
import { berlangsung, NAMA_HARI_SINGKAT, ringkasJadwal } from "@/lib/kegiatan";

export const metadata = { title: "Kegiatan" };

const WARNA: Record<string, string> = {
  tpa: "bg-hijau-muda text-hijau",
  jumat: "bg-emas-muda text-emas-teks",
  kajian: "bg-[#E4ECF6] text-[#1F4A7A]",
  rapat: "bg-keluar-muda text-keluar-gelap",
};
const warna = (k: Kegiatan) => WARNA[k.jenis] ?? "bg-garis-muda text-tinta";
const TITIK: Record<string, string> = { tpa: "bg-hijau", jumat: "bg-emas", kajian: "bg-[#1F4A7A]", rapat: "bg-keluar" };
const pendek = (k: Kegiatan) => (k.jenis === "tpa" ? `TPA ${k.waktu}` : k.jenis === "rapat" ? `Rapat ${k.waktu}` : k.nama);

export default async function KegiatanPage({ searchParams }: PageProps<"/kegiatan">) {
  const sp = await searchParams;
  const hari = hariIni();
  const tampilan = sp.tampilan === "bulan" ? "bulan" : "pekan";
  // Jumat terdekat (hari ini kalau Jumat), lalu 4 pekan ke depan
  const jumat = geserHari(hari, (5 - hariKe(hari) + 7) % 7);
  const jumatDaftar = Array.from({ length: 4 }, (_, i) => geserHari(jumat, i * 7));
  const [saya, kegiatan, petugas, pengumuman] = await Promise.all([
    pengurusSaya(), daftarKegiatan(), petugasJumat(jumat, 4), pengumumanAktif(hari),
  ]);
  const bisaKegiatan = saya.peran !== "bendahara";
  const bisaPetugas = saya.peran === "admin" || saya.peran === "sekretaris";

  const senin = geserHari(hari, -(hariKe(hari) - 1));
  const pekan = Array.from({ length: 7 }, (_, i) => geserHari(senin, i));
  const awal = awalBulan(hari);
  const gridMulai = geserHari(awal, -(hariKe(awal) - 1));
  const gridAkhir = akhirBulan(hari);
  const nHari = Math.ceil(((keDate(gridAkhir).getTime() - keDate(gridMulai).getTime()) / 864e5 + 1) / 7) * 7;
  const bulan = Array.from({ length: nHari }, (_, i) => geserHari(gridMulai, i));

  const chip = (aktif: boolean) => `flex h-11 items-center rounded-full border-[1.5px] px-4 text-[15px] font-bold ${aktif ? "border-hijau bg-hijau text-white" : "border-garis bg-kartu"}`;

  return (
    <>
      <KepalaHalaman judul="Kegiatan & Petugas" tanggal={hari} />
      <div className="flex flex-col gap-4 px-4 pt-4 lg:px-8">
        <div className="grid gap-4 2xl:grid-cols-[minmax(0,1fr)_420px]">
          <div className="flex min-w-0 flex-col gap-4">
            <Kartu>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-extrabold">{tampilan === "pekan" ? `Pekan ${tglPendek(senin)} – ${tgl(pekan[6])}` : bulanTahun(hari)}</h2>
                  <p className="text-sm text-redup">Hari ini terisi hijau · ada kegiatan bergaris emas</p>
                </div>
                <nav className="flex gap-2" aria-label="Tampilan kalender">
                  <Link href="/kegiatan" className={chip(tampilan === "pekan")}>Pekan</Link>
                  <Link href="/kegiatan?tampilan=bulan" className={chip(tampilan === "bulan")}>Bulan</Link>
                </nav>
              </div>

              {tampilan === "pekan" ? (
                <ol className="grid gap-2 md:grid-cols-7">
                  {pekan.map((t) => {
                    const ini = t === hari;
                    const xs = kegiatan.filter((k) => berlangsung(k, t));
                    return (
                      <li key={t} className={`flex flex-wrap items-center gap-1.5 rounded-2xl border p-2.5 md:min-h-28 md:flex-col md:flex-nowrap md:items-stretch ${ini ? "border-hijau bg-hijau-muda" : "border-garis-muda bg-white"}`}>
                        <div className="flex w-24 shrink-0 items-baseline gap-2 md:w-auto md:flex-col md:gap-0">
                          <span className="text-sm font-bold text-redup">{NAMA_HARI_SINGKAT[hariKe(t) - 1]} <span className="text-xs">{hariHijriah(t)}</span></span>
                          <span className={`order-first text-xl font-extrabold md:order-none ${ini ? "text-hijau" : ""}`}>{keDate(t).getUTCDate()}</span>
                        </div>
                        {xs.map((k) => (
                          <span key={k.id} className={`rounded-lg px-2 py-1 text-[13px] leading-tight font-bold ${warna(k)}`}>{pendek(k)}</span>
                        ))}
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <div className="overflow-x-auto">
                  <div className="grid min-w-[560px] grid-cols-7 gap-1 text-center">
                    {NAMA_HARI_SINGKAT.map((h) => <div key={h} className="py-1 text-xs font-bold text-redup">{h}</div>)}
                    {bulan.map((t) => {
                      const xs = kegiatan.filter((k) => berlangsung(k, t));
                      const luar = t.slice(0, 7) !== hari.slice(0, 7);
                      const ini = t === hari;
                      return (
                        <div
                          key={t}
                          className={`flex min-h-20 flex-col gap-0.5 rounded-xl border p-1 text-left ${ini ? "border-hijau bg-hijau text-white" : xs.length && !luar ? "border-emas bg-white" : "border-transparent bg-white/50"} ${luar ? "opacity-50" : ""}`}
                        >
                          <span className="text-sm font-extrabold">{keDate(t).getUTCDate()} <span className="text-[10px] font-medium opacity-75">{hariHijriah(t)}</span></span>
                          {!luar && xs.slice(0, 2).map((k) => (
                            <span key={k.id} className={`truncate rounded px-1 text-[11px] font-bold ${ini ? "bg-white/20 text-white" : warna(k)}`}>{pendek(k)}</span>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </Kartu>

            <Kartu judul="Petugas Jumat · 4 pekan ke depan">
              <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                <table className="w-full min-w-[640px] text-left text-[15px]">
                  <thead>
                    <tr className="text-[13px] font-extrabold tracking-wide text-redup uppercase">
                      <th className="pr-3 pb-2">Tanggal</th><th className="pr-3 pb-2">Khatib</th><th className="pr-3 pb-2">Imam</th><th className="pr-3 pb-2">Muadzin</th><th className="pr-3 pb-2">Status</th><th className="pb-2"><span className="sr-only">Aksi</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {jumatDaftar.map((t) => {
                      const p = petugas.find((x) => x.tanggal === t);
                      return (
                        <BarisPetugas
                          key={t} tanggal={t} bisaUbah={bisaPetugas}
                          label={<><span className="whitespace-nowrap">{tglPanjang(t).replace(/ \d{4}$/, "")}</span>{t === hari && <span className="mt-1 block w-fit rounded-full bg-hijau px-2 py-0.5 text-xs whitespace-nowrap text-white">Hari ini</span>}</>}
                          khatib={p?.khatib ?? null} imam={p?.imam ?? null} muadzin={p?.muadzin ?? null} status={p?.status ?? "belum"}
                        />
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Kartu>

            <Kartu judul="Daftar kegiatan">
              <ul>
                {kegiatan.map((k, i) => (
                  <li key={k.id} className={`flex items-center gap-3 py-3 ${i ? "border-t border-garis-muda" : ""}`}>
                    <span className={`size-3 shrink-0 rounded-full ${TITIK[k.jenis] ?? "bg-redup"}`} />
                    <div className="min-w-0 flex-1">
                      <div className="font-bold">{k.nama}</div>
                      <div className="text-sm text-redup">
                        {k.ulangi === "sekali" ? `${tglPanjang(k.mulai)}, ${k.waktu}` : `${k.ulangi === "mingguan" && k.hari.length === 1 ? `Setiap ${["Senin","Selasa","Rabu","Kamis","Jumat","Sabtu","Ahad"][k.hari[0] - 1]}, ` : k.ulangi === "harian" ? "Setiap hari, " : k.ulangi === "bulanan" ? "Setiap bulan, " : ""}${ringkasJadwal(k)}`}
                        {k.tempat ? ` · ${k.tempat}` : ""}{!k.publik ? " · internal" : ""}
                      </div>
                    </div>
                    {bisaKegiatan && (
                      <form action={hapusKegiatan}>
                        <input type="hidden" name="id" value={k.id} />
                        <TombolHapus pesan={`Hapus kegiatan "${k.nama}" beserta semua jadwal ulangnya?`} label={`Hapus ${k.nama}`} className="flex size-11 items-center justify-center rounded-xl text-redup hover:bg-keluar-muda hover:text-keluar">
                          <Ikon nama="x" ukuran={18} tebal={2.2} />
                        </TombolHapus>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            </Kartu>
          </div>

          <div className="flex flex-col gap-4">
            {bisaKegiatan && (
              <Kartu judul="Tambah kegiatan">
                <p className="-mt-2 mb-3 text-sm text-redup">Kegiatan rutin cukup diisi sekali.</p>
                <FormKegiatan hariIni={hari} />
              </Kartu>
            )}
            <Kartu judul="Pengumuman">
              <ul className="mb-4 flex flex-col gap-3">
                {pengumuman.map((p) => (
                  <li key={p.id} className="flex gap-2 rounded-2xl border border-garis-muda p-3">
                    <div className="flex-1">
                      <div className="font-bold">{p.judul}</div>
                      <p className="text-sm text-redup">{p.isi}</p>
                      <LabelKecil className="mt-1 text-[11px]!">s.d. {p.tampil_sampai ? tglPendek(p.tampil_sampai) : "seterusnya"}</LabelKecil>
                    </div>
                    {bisaPetugas && (
                      <form action={hapusPengumuman}>
                        <input type="hidden" name="id" value={p.id} />
                        <TombolHapus pesan={`Hapus pengumuman "${p.judul}"?`} label={`Hapus pengumuman ${p.judul}`} className="flex size-10 items-center justify-center rounded-xl text-redup hover:bg-keluar-muda hover:text-keluar">
                          <Ikon nama="x" ukuran={16} tebal={2.2} />
                        </TombolHapus>
                      </form>
                    )}
                  </li>
                ))}
                {!pengumuman.length && <li className="text-sm text-redup">Belum ada pengumuman aktif.</li>}
              </ul>
              {bisaPetugas && <FormPengumuman hariIni={hari} />}
            </Kartu>
          </div>
        </div>
      </div>
    </>
  );
}
