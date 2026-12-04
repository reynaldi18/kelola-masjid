import Link from "next/link";
import { FormMasuk } from "./form";
import { Ikon, PolaGeometris } from "@/components/ikon";

export const metadata = { title: "Masuk" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const lanjut = typeof sp.lanjut === "string" ? sp.lanjut : "/beranda";
  const galat = sp.galat === "bukan-pengurus" ? "Akun ini belum terdaftar sebagai pengurus aktif." : undefined;
  return (
    <div className="flex min-h-dvh items-center justify-center p-4">
      <div className="w-full max-w-[420px] overflow-hidden rounded-3xl border border-garis bg-kartu">
        <div className="relative overflow-hidden bg-hijau px-6 py-7 text-white">
          <PolaGeometris id="pola-login" />
          <div className="relative flex items-center gap-3">
            <span className="flex size-12 items-center justify-center rounded-[10px] bg-emas">
              <Ikon nama="logo" ukuran={30} warna="#0F4C3A" />
            </span>
            <div>
              <div className="text-[13px] font-extrabold tracking-wider text-emas-muda uppercase">Pengurus DKM</div>
              <h1 className="text-2xl font-extrabold">Kelola Masjid</h1>
            </div>
          </div>
        </div>
        <div className="p-6">
          <p className="mb-5 text-[15px] text-redup">Masuk dengan akun pengurus untuk mencatat kas dan mengatur kegiatan.</p>
          <FormMasuk lanjut={lanjut} galatAwal={galat} />
          <Link href="/publik" className="mt-5 flex min-h-11 items-center justify-center text-[15px] font-bold text-hijau">
            Lihat halaman jamaah
          </Link>
        </div>
      </div>
    </div>
  );
}
