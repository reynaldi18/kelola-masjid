import { FormCatat } from "./form";
import { KepalaHalaman } from "@/components/kepala";
import { ambilMasjid, ambilMaster, pengurusSaya, ringkasanPeriode } from "@/lib/data";
import { hariIni } from "@/lib/format";
import { Peringatan } from "@/components/ui";

export const metadata = { title: "Catat Transaksi" };

export default async function CatatPage() {
  const hari = hariIni();
  const [saya, masjid, master, saldo] = await Promise.all([pengurusSaya(), ambilMasjid(), ambilMaster(), ringkasanPeriode(hari, hari)]);
  const dana = master.dana.map((d) => ({
    id: d.id, nama: d.nama, terikat: d.terikat, saldo: saldo.find((s) => s.dana_id === d.id)?.saldo_akhir ?? 0,
  }));
  return (
    <>
      <KepalaHalaman judul="Catat Transaksi" kembali="/keuangan" />
      {saya.peran === "admin" || saya.peran === "bendahara" ? (
        <FormCatat
          kategori={master.kategori} dana={dana} akun={master.akun} danaKategori={master.danaKategori}
          batas={masjid.batas_persetujuan} hariIni={hari}
        />
      ) : (
        <div className="mx-auto max-w-xl px-4 pt-4">
          <Peringatan judul="Hanya Bendahara atau Ketua">yang bisa mencatat transaksi keuangan.</Peringatan>
        </div>
      )}
    </>
  );
}
