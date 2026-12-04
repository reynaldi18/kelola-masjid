"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ikon, PolaGeometris } from "./ikon";

const MENU = [
  { href: "/beranda", label: "Beranda", ikon: "beranda" },
  { href: "/keuangan", label: "Keuangan", ikon: "keuangan" },
  { href: "/kegiatan", label: "Kegiatan", ikon: "kalender" },
  { href: "/jamaah", label: "Jamaah", ikon: "jamaah" },
  { href: "/laporan", label: "Laporan", ikon: "laporan" },
];

function aktif(path: string, href: string) {
  return path === href || path.startsWith(href + "/");
}

export function Sidebar({ masjid, nama, jabatan, inisial }: { masjid: string; nama: string; jabatan: string; inisial: string }) {
  const path = usePathname();
  return (
    <aside className="tanpa-cetak relative hidden w-64 shrink-0 flex-col overflow-hidden bg-hijau text-white lg:flex">
      <PolaGeometris id="pola-sidebar" />
      <div className="relative flex items-center gap-3 px-5 pt-6 pb-8">
        <span className="flex size-11 items-center justify-center rounded-[10px] bg-emas">
          <Ikon nama="logo" ukuran={26} warna="#0F4C3A" />
        </span>
        <div>
          <div className="text-[17px] font-extrabold">Kelola Masjid</div>
          <div className="text-sm text-hijau-pucat">{masjid.replace(/^Masjid\s+/, "")}</div>
        </div>
      </div>
      <nav aria-label="Menu utama" className="relative flex flex-col gap-1 px-3">
        {MENU.map((m) => {
          const a = aktif(path, m.href);
          return (
            <Link
              key={m.href}
              href={m.href}
              aria-current={a ? "page" : undefined}
              className={`flex h-12 items-center gap-3 rounded-[14px] px-3.5 text-base ${a ? "bg-white font-extrabold text-hijau" : "font-semibold text-hijau-pucat hover:bg-white/10"}`}
            >
              <Ikon nama={m.ikon} ukuran={22} tebal={a ? 2 : 1.8} />
              {m.label}
            </Link>
          );
        })}
      </nav>
      <div className="relative mt-auto border-t border-white/15 p-4">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-full bg-emas-muda text-[15px] font-extrabold text-hijau">{inisial}</span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[15px] font-bold">{nama}</div>
            <div className="text-[13px] text-hijau-pucat">{jabatan}</div>
          </div>
        </div>
        <form action="/keluar" method="post" className="mt-3">
          <button className="flex h-11 w-full items-center gap-2 rounded-xl px-2 text-sm font-semibold text-hijau-pucat hover:bg-white/10">
            <Ikon nama="keluarAkun" ukuran={20} />
            Keluar
          </button>
        </form>
      </div>
    </aside>
  );
}

export function BottomNav() {
  const path = usePathname();
  return (
    <nav
      aria-label="Menu utama"
      className="tanpa-cetak fixed inset-x-0 bottom-0 z-30 flex border-t border-garis bg-kartu px-1 pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {MENU.map((m) => {
        const a = aktif(path, m.href);
        return (
          <Link
            key={m.href}
            href={m.href}
            aria-current={a ? "page" : undefined}
            className={`flex flex-1 flex-col items-center gap-[3px] pt-2 pb-2.5 text-xs ${a ? "font-extrabold text-hijau" : "font-semibold text-redup"}`}
          >
            <span className={`flex h-[30px] w-14 items-center justify-center rounded-full ${a ? "bg-hijau-muda" : ""}`}>
              <Ikon nama={m.ikon} ukuran={22} tebal={a ? 2 : 1.8} />
            </span>
            {m.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Tombol "+ Catat" mengambang (mobile). Disembunyikan di halaman catat sendiri. */
export function TombolCatat() {
  const path = usePathname();
  if (path.startsWith("/keuangan/catat") || path.startsWith("/keuangan/infaq-jumat")) return null;
  return (
    <Link
      href="/keuangan/catat"
      className="tanpa-cetak fixed right-4 bottom-[88px] z-30 flex h-14 items-center gap-2 rounded-[18px] bg-hijau pr-[22px] pl-[18px] text-[17px] font-extrabold text-white shadow-[0_8px_20px_rgba(10,54,40,0.28)] lg:hidden"
    >
      <Ikon nama="plus" ukuran={24} tebal={2.4} />
      Catat
    </Link>
  );
}
