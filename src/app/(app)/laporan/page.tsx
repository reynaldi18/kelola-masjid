import Link from "next/link";
import { Ikon } from "@/components/ikon";
import { KepalaHalaman } from "@/components/kepala";
import { TombolCetak } from "@/components/tombol-cetak";
import { Badge, Kartu, LabelKecil, tombol } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import {
  ambilMasjid, infaqJumatTerakhir, jumlahMenunggu, rekapKategori, ringkasanPeriode, type Jenis,
} from "@/lib/data";
import {
  awalBulan, bulanTahun, geserHari, hariIni, hijriah, rp, rpTanda, tgl, tglPendek,
} from "@/lib/format";

export const metadata = { title: "Laporan" };

const PERIODE = [
  { kunci: "pekan", label: "Pekan ini" },
  { kunci: "bulan", label: "Bulan ini" },
  { kunci: "3bulan", label: "3 bulan" },
  { kunci: "tahun", label: "Tahun ini" },
] as const;

function rentang(kunci: string, hari: string) {
  switch (kunci) {
    case "pekan": return { dari: geserHari(hari, -6), judul: `${tglPendek(geserHari(hari, -6))} – ${tgl(hari)}` };
    case "3bulan": {
      const d = awalBulan(geserHari(awalBulan(geserHari(awalBulan(hari), -1)), -1));
      return { dari: d, judul: `${bulanTahun(d).split(" ")[0]} – ${bulanTahun(hari)}` };
    }
    case "tahun": return { dari: `${hari.slice(0, 4)}-01-01`, judul: `Tahun ${hari.slice(0, 4)}` };
    default: return { dari: awalBulan(hari), judul: bulanTahun(hari) };
  }
}

export default async function LaporanPage({ searchParams }: PageProps<"/laporan">) {
  const sp = await searchParams;
  const kunci = PERIODE.some((p) => p.kunci === sp.periode) ? String(sp.periode) : "bulan";
  const hari = hariIni();
  const { dari, judul } = rentang(kunci, hari);
  const supabase = await createClient();
  const [masjid, dana, kategori, menunggu, infaq, pengurus] = await Promise.all([
    ambilMasjid(), ringkasanPeriode(dari, hari), rekapKategori(dari, hari), jumlahMenunggu(), infaqJumatTerakhir(hari),
    supabase.from("pengurus").select("nama, jabatan, peran").in("peran", ["admin", "bendahara"]).eq("aktif", true),
  ]);
  const jml = (k: "saldo_awal" | "masuk" | "keluar" | "saldo_akhir") => dana.reduce((s, d) => s + d[k], 0);
  const per = (j: Jenis) => kategori.filter((k) => k.jenis === j);
  const ketua = pengurus.data?.find((p) => p.peran === "admin");
  const bendahara = pengurus.data?.find((p) => p.peran === "bendahara");

  return (
    <>
      <KepalaHalaman
        judul="Laporan Keuangan"
        sub={`${masjid.nama} · disusun otomatis dari catatan Bendahara`}
        aksi={
          <div className="tanpa-cetak flex gap-2 max-lg:[&>*]:h-12 max-lg:[&>*]:border-white max-lg:[&>*]:text-white">
            <a href={`/api/laporan?dari=${dari}&sampai=${hari}`} className={tombol.garis}>
              <Ikon nama="unduh" ukuran={20} />
              Excel
            </a>
            <TombolCetak label="PDF" />
          </div>
        }
      />

      <div className="flex flex-col gap-4 px-4 pt-4 lg:px-8">
        <nav aria-label="Periode" className="tanpa-cetak -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:px-0">
          {PERIODE.map((p) => (
            <Link
              key={p.kunci} href={`/laporan?periode=${p.kunci}`} aria-current={p.kunci === kunci ? "page" : undefined}
              className={`flex h-11 items-center rounded-full border-[1.5px] px-4 text-[15px] font-bold whitespace-nowrap ${p.kunci === kunci ? "border-hijau bg-hijau text-white" : "border-garis bg-kartu"}`}
            >
              {p.label}
            </Link>
          ))}
        </nav>

        <div>
          <div className="text-xl font-extrabold">{judul} · s.d. {tglPendek(hari)}</div>
          <div className="text-sm text-redup">{hijriah(dari).replace(/ H$/, "")} – {hijriah(hari)}</div>
        </div>

        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <div className="rounded-[20px] border border-garis bg-kartu p-4">
            <LabelKecil>Saldo awal · {tglPendek(dari)}</LabelKecil>
            <div className="angka mt-1 text-xl font-extrabold">{rp(jml("saldo_awal"))}</div>
          </div>
          <div className="rounded-[20px] bg-masuk-muda p-4">
            <LabelKecil className="text-masuk!">Total Uang Masuk</LabelKecil>
            <div className="angka mt-1 text-xl font-extrabold text-masuk">{rpTanda(jml("masuk"), "masuk")}</div>
          </div>
          <div className="rounded-[20px] bg-keluar-muda p-4">
            <LabelKecil className="text-keluar!">Total Uang Keluar</LabelKecil>
            <div className="angka mt-1 text-xl font-extrabold text-keluar">{rpTanda(jml("keluar"), "keluar")}</div>
          </div>
          <div className="rounded-[20px] bg-hijau p-4 text-white">
            <div className="text-[13px] font-extrabold tracking-[0.6px] text-hijau-pucat uppercase">Saldo akhir · {tglPendek(hari)}</div>
            <div className="angka mt-1 text-xl font-extrabold">{rp(jml("saldo_akhir"))}</div>
          </div>
        </div>

        <Kartu judul="Saldo per Dana">
          <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <table className="w-full min-w-[560px] text-left">
              <thead>
                <tr className="border-b border-garis text-[13px] font-extrabold tracking-wide text-redup uppercase">
                  <th className="py-2 font-extrabold">Dana</th>
                  <th className="py-2 text-right font-extrabold">Saldo awal</th>
                  <th className="py-2 text-right font-extrabold">+ Masuk</th>
                  <th className="py-2 text-right font-extrabold">− Keluar</th>
                  <th className="py-2 text-right font-extrabold">Saldo akhir</th>
                </tr>
              </thead>
              <tbody>
                {dana.map((d) => (
                  <tr key={d.dana_id} className="border-b border-garis-muda">
                    <td className="py-3 font-bold">
                      <span className="flex items-center gap-2">{d.nama} {d.terikat && <Badge jenis="terikat" kecil />}</span>
                    </td>
                    <td className="angka py-3 text-right">{rp(d.saldo_awal)}</td>
                    <td className="angka py-3 text-right text-masuk">{d.masuk ? rpTanda(d.masuk, "masuk") : "Rp0"}</td>
                    <td className="angka py-3 text-right text-keluar">{d.keluar ? rpTanda(d.keluar, "keluar") : "Rp0"}</td>
                    <td className="angka py-3 text-right font-extrabold">{rp(d.saldo_akhir)}</td>
                  </tr>
                ))}
                <tr className="font-extrabold">
                  <td className="py-3">Total</td>
                  <td className="angka py-3 text-right">{rp(jml("saldo_awal"))}</td>
                  <td className="angka py-3 text-right text-masuk">{rpTanda(jml("masuk"), "masuk")}</td>
                  <td className="angka py-3 text-right text-keluar">{rpTanda(jml("keluar"), "keluar")}</td>
                  <td className="angka py-3 text-right text-hijau">{rp(jml("saldo_akhir"))}</td>
                </tr>
              </tbody>
            </table>
          </div>
          {menunggu.jumlah > 0 && (
            <p className="mt-3 text-sm text-tunggu">
              Belum termasuk {menunggu.jumlah} pengeluaran yang menunggu persetujuan ({rp(menunggu.total)}).
            </p>
          )}
        </Kartu>

        <div className="grid gap-4 xl:grid-cols-2">
          {(["masuk", "keluar"] as const).map((j) => {
            const xs = per(j);
            const total = xs.reduce((s, k) => s + k.total, 0);
            return (
              <Kartu key={j} judul={<span className="flex w-full items-baseline justify-between gap-3">
                <span>Uang {j === "masuk" ? "Masuk" : "Keluar"} per kategori</span>
                <span className={`angka text-base ${j === "masuk" ? "text-masuk" : "text-keluar"}`}>{rpTanda(total, j)}</span>
              </span>}>
                <ul className="flex flex-col gap-3">
                  {xs.map((k) => (
                    <li key={k.kategori}>
                      <div className="flex justify-between gap-3">
                        <span className="font-semibold">{k.kategori}</span>
                        <span className={`angka font-extrabold ${j === "masuk" ? "text-masuk" : "text-keluar"}`}>{rpTanda(k.total, j)}</span>
                      </div>
                      <div className="mt-1.5 h-1.5 rounded-md bg-garis-muda">
                        <div className={`h-1.5 rounded-md ${j === "masuk" ? "bg-masuk" : "bg-keluar"}`} style={{ width: `${Math.max(2, (k.total / (total || 1)) * 100)}%` }} />
                      </div>
                    </li>
                  ))}
                  {!xs.length && <li className="text-redup">Tidak ada transaksi.</li>}
                </ul>
              </Kartu>
            );
          })}
        </div>

        <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
          <Kartu judul="Pengesahan">
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { peran: "Disusun · Bendahara", nama: bendahara?.nama },
                { peran: "Diperiksa · Ketua DKM", nama: ketua?.nama },
              ].map((p) => (
                <div key={p.peran} className="rounded-2xl border border-garis-muda p-4">
                  <LabelKecil>{p.peran}</LabelKecil>
                  <div className="mt-8 border-b border-dashed border-garis" />
                  <div className="mt-2 font-extrabold">{p.nama ?? "—"}</div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-sm text-redup">Tanda tangan dibubuhkan pada hasil cetak.</p>
          </Kartu>
          {infaq[0] && (
            <Kartu judul="Laporan Kas Jumat" aksi={{ href: `/keuangan/infaq-jumat/${infaq[0].tanggal}`, label: "Bagikan" }} className="tanpa-cetak">
              <p className="mb-3 text-sm text-redup">Gambar persegi 1080 × 1080 untuk grup WhatsApp jamaah.</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/kartu-kas/${infaq[0].tanggal}`} alt={`Kartu Laporan Kas Jumat ${tgl(infaq[0].tanggal)}`} width={1080} height={1080} className="h-auto w-full rounded-xl border border-garis" />
            </Kartu>
          )}
        </div>
      </div>
    </>
  );
}
