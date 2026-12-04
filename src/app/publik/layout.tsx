import Link from "next/link";
import { Ikon, PolaGeometris } from "@/components/ikon";
import { ambilMasjid } from "@/lib/data";

export async function generateMetadata() {
  const m = await ambilMasjid();
  return { title: { default: m.nama, template: `%s · ${m.nama}` }, description: m.deskripsi_publik ?? undefined };
}

export default async function LayoutPublik({ children }: LayoutProps<"/publik">) {
  const m = await ambilMasjid();
  return (
    <div className="min-h-dvh bg-pasir">
      <header className="relative overflow-hidden bg-hijau text-white">
        <PolaGeometris id="pola-publik" />
        <div className="relative mx-auto max-w-5xl px-4 pt-6 pb-8 lg:px-8 lg:pt-10 lg:pb-12">
          <Link href="/publik" className="inline-flex items-center gap-3">
            <span className="flex size-12 items-center justify-center rounded-xl bg-emas text-hijau">
              <Ikon nama="logo" ukuran={30} tebal={1.8} />
            </span>
            <span>
              <span className="block text-[13px] font-extrabold tracking-[0.6px] text-hijau-pucat uppercase">Halaman Jamaah</span>
              <span className="block text-[22px] leading-tight font-extrabold lg:text-[28px]">{m.nama}</span>
            </span>
          </Link>
          <p className="mt-2 text-[15px] text-hijau-pucat">{[m.alamat, m.kota].filter(Boolean).join(", ")}</p>
          {m.deskripsi_publik && <p className="mt-3 max-w-2xl text-[15px] text-white/90">{m.deskripsi_publik}</p>}
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 pt-4 pb-32 lg:px-8 lg:pt-6">{children}</main>
    </div>
  );
}
