import Link from "next/link";
import { Ikon, PolaGeometris } from "./ikon";
import { hijriah, tglPanjang } from "@/lib/format";

/** Judul halaman pengurus: hijau penuh di mobile, polos di desktop. */
export function KepalaHalaman({
  judul, sub, tanggal, aksi, kembali, children,
}: {
  judul: string; sub?: string; tanggal?: string; kembali?: string;
  aksi?: React.ReactNode; children?: React.ReactNode;
}) {
  return (
    <header className="relative overflow-hidden bg-hijau px-4 pt-5 pb-6 text-white lg:bg-transparent lg:px-8 lg:pt-8 lg:pb-2 lg:text-tinta">
      <div className="lg:hidden"><PolaGeometris id="pola-kepala" /></div>
      <div className="relative flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2">
          {kembali && (
            <Link href={kembali} aria-label="Kembali" className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-xl hover:bg-white/10 lg:hover:bg-garis-muda">
              <Ikon nama="kiri" ukuran={24} tebal={2.2} />
            </Link>
          )}
          <div className="min-w-0">
            <h1 className="text-[22px] leading-tight font-extrabold lg:text-[28px]">{judul}</h1>
            {(sub || tanggal) && (
              <p className="mt-1 text-[15px] text-hijau-pucat lg:text-redup">
                {sub}
                {tanggal && (
                  <>
                    {tglPanjang(tanggal)} <span className="text-[13px] opacity-80">· {hijriah(tanggal)}</span>
                  </>
                )}
              </p>
            )}
          </div>
        </div>
        {aksi && <div className="flex flex-wrap gap-2">{aksi}</div>}
      </div>
      {children}
    </header>
  );
}
