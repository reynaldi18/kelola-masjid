import { redirect } from "next/navigation";
import { KepalaHalaman } from "@/components/kepala";
import { Kosong } from "@/components/ui";
import { daftarTransaksi } from "@/lib/data";

export const metadata = { title: "Persetujuan" };

/** Membuka pengeluaran menunggu yang paling lama diajukan. */
export default async function PersetujuanPage() {
  const antrian = await daftarTransaksi({ status: "menunggu" });
  const pertama = antrian.at(-1);
  if (pertama) redirect(`/keuangan/${pertama.id}`);
  return (
    <>
      <KepalaHalaman judul="Persetujuan Pengeluaran" kembali="/beranda" />
      <div className="mx-auto max-w-xl px-4 pt-4 lg:mx-0 lg:px-8">
        <Kosong judul="Tidak ada yang menunggu" isi="Semua pengeluaran sudah diputuskan." />
      </div>
    </>
  );
}
