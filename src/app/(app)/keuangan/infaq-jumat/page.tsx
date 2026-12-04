import { redirect } from "next/navigation";
import { FormInfaq } from "./form";
import { KepalaHalaman } from "@/components/kepala";
import { Badge, Peringatan } from "@/components/ui";
import { ambilInfaqJumat, infaqJumatTerakhir, pengurusSaya } from "@/lib/data";
import { geserHari, hariIni, hariKe, hijriah, tglPanjang, tglPendek } from "@/lib/format";

export const metadata = { title: "Infaq Jumat" };

/** Jumat terakhir pada atau sebelum tanggal. */
function jumatTerakhir(iso: string) {
  const h = hariKe(iso);
  return geserHari(iso, -((h - 5 + 7) % 7));
}

export default async function InfaqJumatPage({ searchParams }: PageProps<"/keuangan/infaq-jumat">) {
  const sp = await searchParams;
  const saya = await pengurusSaya();
  const minta = typeof sp.tanggal === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.tanggal) ? sp.tanggal : hariIni();
  const tanggal = jumatTerakhir(minta);

  if (!sp.diurungkan && (await ambilInfaqJumat(tanggal))) redirect(`/keuangan/infaq-jumat/${tanggal}`);
  const lalu = (await infaqJumatTerakhir(geserHari(tanggal, -1)))[0];

  return (
    <>
      <KepalaHalaman judul="Infaq Jumat" kembali="/keuangan" />
      <div className="mx-auto flex max-w-xl flex-col gap-5 px-4 pt-4 lg:mx-0 lg:px-8">
        <div className="rounded-2xl border border-garis bg-kartu p-4">
          <div className="text-xl font-extrabold">{tglPanjang(tanggal)}</div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-redup">
            {hijriah(tanggal)}
            <span className="rounded-full bg-hijau-muda px-2.5 py-0.5 text-[13px] font-bold text-hijau">Dana Operasional</span>
          </div>
        </div>
        {sp.diurungkan && <Peringatan judul="Infaq Jumat diurungkan">kedua transaksinya dibatalkan. Silakan isi ulang.</Peringatan>}
        {saya.peran === "admin" || saya.peran === "bendahara" ? (
          <FormInfaq
            key={tanggal}
            tanggal={tanggal}
            jumatLalu={lalu ? { tanggal: tglPendek(lalu.tanggal), total: lalu.kotak_amal + lalu.qris } : undefined}
            saksiAwal={lalu?.saksi ?? []}
          />
        ) : (
          <div><Badge jenis="menunggu" label="Hanya Bendahara atau Ketua yang bisa mencatat" /></div>
        )}
      </div>
    </>
  );
}
