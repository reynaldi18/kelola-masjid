import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { urungkanInfaqJumat } from "../../actions";
import { teksWhatsApp } from "@/components/kartu-kas-jumat";
import { Ikon } from "@/components/ikon";
import { KepalaHalaman } from "@/components/kepala";
import { Peringatan, tombol } from "@/components/ui";
import { ambilMasjid, dataKasJumat, pengurusSaya } from "@/lib/data";
import { rp } from "@/lib/format";

export const metadata = { title: "Laporan Kas Jumat" };

export default async function InfaqTersimpan({ params, searchParams }: PageProps<"/keuangan/infaq-jumat/[tanggal]">) {
  const { tanggal } = await params;
  const sp = await searchParams;
  const [data, masjid, saya, h] = await Promise.all([dataKasJumat(tanggal), ambilMasjid(), pengurusSaya(), headers()]);
  if (!data.infaq) notFound();

  const asal = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const kartu = { ...data, masjid };
  const pesan = teksWhatsApp(kartu, `${asal}/publik`);
  const total = data.infaq.kotak_amal + data.infaq.qris;

  return (
    <>
      <KepalaHalaman judul="Laporan Kas Jumat" kembali="/keuangan" />
      <div className="mx-auto flex max-w-xl flex-col gap-4 px-4 pt-4 lg:mx-0 lg:px-8">
        {sp.baru && (
          <div role="status" className="flex items-center gap-3 rounded-2xl bg-hijau p-4 text-white">
            <span className="flex size-8 items-center justify-center rounded-full bg-emas"><Ikon nama="cek" ukuran={20} tebal={3} warna="#0A3628" /></span>
            <div className="flex-1">
              <div className="font-extrabold">Infaq Jumat tersimpan</div>
              <div className="text-sm text-hijau-pucat">+{rp(total)} masuk ke Dana Operasional</div>
            </div>
            {(saya.peran === "admin" || saya.peran === "bendahara") && (
              <form action={urungkanInfaqJumat}>
                <input type="hidden" name="tanggal" value={tanggal} />
                <button className="h-11 px-2 font-extrabold text-emas-muda">Urungkan</button>
              </form>
            )}
          </div>
        )}
        {typeof sp.galat === "string" && <Peringatan jenis="bahaya" judul="Gagal">{sp.galat}</Peringatan>}

        <div>
          <h2 className="text-lg font-extrabold">Siap dibagikan ke grup jamaah</h2>
          <p className="text-sm text-redup">Gambar persegi, jelas dibaca di WhatsApp.</p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/api/kartu-kas/${tanggal}`} alt={`Kartu Laporan Kas Jumat ${tanggal}`} width={1080} height={1080}
          className="aspect-square h-auto w-full rounded-2xl border border-garis bg-kartu shadow-sm"
        />

        <label className="flex flex-col gap-1.5">
          <span className="text-[15px] font-extrabold">Pesan pengantar</span>
          <textarea readOnly rows={6} defaultValue={pesan} className="rounded-[14px] border-[1.5px] border-garis bg-white px-4 py-3 text-[15px]" />
        </label>

        <a href={`https://wa.me/?text=${encodeURIComponent(pesan)}`} target="_blank" rel="noreferrer" className={tombol.utama}>
          <Ikon nama="wa" ukuran={22} />
          Bagikan ke WhatsApp
        </a>
        <a href={`/api/kartu-kas/${tanggal}`} download={`laporan-kas-jumat-${tanggal}.png`} className={tombol.garis}>
          <Ikon nama="unduh" ukuran={20} />
          Unduh gambar
        </a>
        <Link href="/beranda" className="flex min-h-11 items-center justify-center font-bold text-redup">Ke Beranda</Link>
      </div>
    </>
  );
}
