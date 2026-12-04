import Link from "next/link";
import { Ikon } from "./ikon";
import { bulanPendek, rp, rpTanda } from "@/lib/format";
import type { Status, Transaksi } from "@/lib/data";

export const tombol = {
  utama:
    "inline-flex h-14 items-center justify-center gap-2 rounded-2xl bg-hijau px-5 text-[17px] font-extrabold text-white hover:bg-hijau-gelap disabled:opacity-50",
  garis:
    "inline-flex h-14 items-center justify-center gap-2 rounded-2xl border-[1.5px] border-hijau px-5 text-[17px] font-bold text-hijau hover:bg-hijau-muda",
  bahaya:
    "inline-flex h-14 items-center justify-center gap-2 rounded-2xl border-2 border-keluar px-5 text-[17px] font-extrabold text-keluar hover:bg-keluar-muda",
  kecil:
    "inline-flex h-12 items-center justify-center gap-2 rounded-[14px] bg-hijau px-4 text-base font-extrabold text-white hover:bg-hijau-gelap",
};

export function Kartu({
  judul, aksi, children, className = "",
}: { judul?: React.ReactNode; aksi?: { href: string; label: string }; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-[20px] border border-garis bg-kartu p-4 sm:p-5 ${className}`}>
      {(judul || aksi) && (
        <div className="mb-3 flex items-center justify-between gap-3">
          {judul && <h2 className="text-lg font-extrabold">{judul}</h2>}
          {aksi && (
            <Link href={aksi.href} className="flex min-h-11 items-center gap-1 text-[15px] font-bold text-hijau">
              {aksi.label}
              <Ikon nama="kanan" ukuran={18} tebal={2.2} />
            </Link>
          )}
        </div>
      )}
      {children}
    </section>
  );
}

export function LabelKecil({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`text-[13px] font-extrabold tracking-[0.6px] text-redup uppercase ${className}`}>{children}</div>;
}

const GAYA_STATUS: Record<string, { bg: string; fg: string; ikon: string; label: string }> = {
  disetujui: { bg: "bg-masuk-muda", fg: "text-masuk", ikon: "cek", label: "Disetujui" },
  menunggu: { bg: "bg-tunggu-muda", fg: "text-tunggu", ikon: "jam", label: "Menunggu persetujuan" },
  ditolak: { bg: "bg-keluar-muda", fg: "text-keluar", ikon: "x", label: "Ditolak" },
  dibatalkan: { bg: "bg-garis-muda", fg: "text-redup", ikon: "x", label: "Dibatalkan" },
  terikat: { bg: "bg-emas-muda", fg: "text-emas-teks", ikon: "gembok", label: "Terikat" },
};

export function Badge({ jenis, label, kecil }: { jenis: Status | "terikat"; label?: string; kecil?: boolean }) {
  const g = GAYA_STATUS[jenis];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full py-[3px] pr-[9px] pl-[7px] font-bold whitespace-nowrap ${g.bg} ${g.fg} ${kecil ? "text-xs" : "text-[13px]"}`}
    >
      <Ikon nama={g.ikon} ukuran={kecil ? 12 : 14} tebal={2.2} />
      {label ?? g.label}
    </span>
  );
}

export function Nominal({ n, jenis, className = "" }: { n: number; jenis: "masuk" | "keluar"; className?: string }) {
  return (
    <span className={`angka font-extrabold ${jenis === "masuk" ? "text-masuk" : "text-keluar"} ${className}`}>
      {rpTanda(n, jenis)}
    </span>
  );
}

export function IkonKategori({ ikon, jenis, ukuran = 44 }: { ikon: string; jenis: "masuk" | "keluar"; ukuran?: number }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-xl ${jenis === "masuk" ? "bg-masuk-muda text-masuk" : "bg-keluar-muda text-keluar"}`}
      style={{ width: ukuran, height: ukuran }}
    >
      <Ikon nama={ikon} ukuran={Math.round(ukuran / 2)} />
    </span>
  );
}

export function BarisTransaksi({ t, garis = true, denganKategori = false }: { t: Transaksi; garis?: boolean; denganKategori?: boolean }) {
  const sub = [t.pihak, t.akun.nama, t.dana.nama, denganKategori ? t.kategori.nama : null].filter(Boolean).join(" · ");
  return (
    <Link
      href={`/keuangan/${t.id}`}
      className={`flex items-start gap-3 py-3.5 hover:bg-pasir/60 ${garis ? "border-t border-garis-muda" : ""}`}
    >
      <IkonKategori ikon={t.kategori.ikon} jenis={t.jenis} />
      <div className="min-w-0 flex-1">
        <div className="leading-snug font-semibold">{t.judul}</div>
        <div className="mt-0.5 text-sm leading-snug text-redup">{sub}</div>
        {t.status !== "disetujui" && (
          <div className="mt-1.5">
            <Badge jenis={t.status} />
          </div>
        )}
      </div>
      <div className="pt-px text-right">
        <Nominal n={t.nominal} jenis={t.jenis} />
      </div>
    </Link>
  );
}

export function Kosong({ judul, isi, aksi }: { judul: string; isi?: string; aksi?: { href: string; label: string } }) {
  return (
    <div className="rounded-2xl border-[1.5px] border-dashed border-garis px-4 py-6 text-center">
      <div className="mx-auto flex size-16 items-center justify-center rounded-[20px] bg-hijau-muda text-hijau">
        <Ikon nama="keuangan" ukuran={30} />
      </div>
      <div className="mt-3 text-[17px] font-extrabold">{judul}</div>
      {isi && <div className="mt-1 text-[15px] text-redup">{isi}</div>}
      {aksi && (
        <Link href={aksi.href} className={`${tombol.kecil} mt-3.5`}>
          <Ikon nama="plus" ukuran={20} tebal={2.4} />
          {aksi.label}
        </Link>
      )}
    </div>
  );
}

export function Peringatan({ jenis = "tunggu", judul, children }: { jenis?: "tunggu" | "bahaya"; judul: string; children?: React.ReactNode }) {
  const g =
    jenis === "tunggu"
      ? "bg-tunggu-muda border-[#E9CF94] text-tunggu"
      : "bg-keluar-muda border-[#E2B3A4] text-keluar-gelap";
  return (
    <div role={jenis === "bahaya" ? "alert" : undefined} className={`flex gap-2.5 rounded-[14px] border p-3.5 ${g}`}>
      <Ikon nama={jenis === "tunggu" ? "jam" : "peringatan"} ukuran={22} tebal={2} />
      <div className="text-[15px] leading-relaxed">
        <b>{judul}</b>
        {children && <> — {children}</>}
      </div>
    </div>
  );
}

/** Kartu saldo satu dana dengan progress terhadap saldo total. */
export function BarisDana({
  nama, deskripsi, terikat, saldo, total, garis,
}: { nama: string; deskripsi: string | null; terikat: boolean; saldo: number; total: number; garis?: boolean }) {
  const pct = total > 0 ? Math.max(2, Math.round((saldo / total) * 100)) : 0;
  return (
    <div className={`flex items-center gap-3 py-3 ${garis ? "border-t border-garis-muda" : ""}`}>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold">{nama}</span>
          {terikat && <Badge jenis="terikat" kecil />}
        </div>
        {deskripsi && <div className="text-[13px] text-redup">{deskripsi}</div>}
        <div className="mt-2 h-1.5 rounded-md bg-garis-muda">
          <div className={`h-1.5 rounded-md ${terikat ? "bg-emas" : "bg-hijau"}`} style={{ width: `${pct}%` }} />
        </div>
      </div>
      <div className="angka font-extrabold">{rp(saldo)}</div>
    </div>
  );
}

/** Grafik batang masuk vs keluar per bulan (SVG statis). */
export function GrafikTren({ data }: { data: { bulan: string; masuk: number; keluar: number }[] }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.masuk, d.keluar]));
  const langkah = max > 20_000_000 ? 10_000_000 : 5_000_000;
  const atas = Math.ceil(max / langkah) * langkah;
  const garisBantu = Array.from({ length: atas / langkah }, (_, i) => (i + 1) * langkah);
  const W = 320, H = 170, kiri = 34, bawah = 22;
  const lebarGrup = (W - kiri) / data.length;
  const bw = Math.min(14, lebarGrup / 3.2);
  const y = (v: number) => (H - bawah) - (v / atas) * (H - bawah - 8);
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Grafik uang masuk dan keluar per bulan">
        {garisBantu.map((g) => (
          <g key={g}>
            <line x1={kiri} x2={W} y1={y(g)} y2={y(g)} stroke="#EFE7D6" />
            <text x={kiri - 6} y={y(g) + 4} textAnchor="end" fontSize="10" fill="#58635D">{g / 1_000_000} jt</text>
          </g>
        ))}
        <line x1={kiri} x2={W} y1={H - bawah} y2={H - bawah} stroke="#E5DBC6" />
        {data.map((d, i) => {
          const cx = kiri + lebarGrup * i + lebarGrup / 2;
          return (
            <g key={d.bulan}>
              <rect x={cx - bw - 1.5} y={y(d.masuk)} width={bw} height={H - bawah - y(d.masuk)} rx="3" fill="#1E7A4C" />
              <rect x={cx + 1.5} y={y(d.keluar)} width={bw} height={H - bawah - y(d.keluar)} rx="3" fill="#A8381E" />
              <text x={cx} y={H - 6} textAnchor="middle" fontSize="11" fontWeight={i === data.length - 1 ? 800 : 500} fill={i === data.length - 1 ? "#1D2823" : "#58635D"}>
                {bulanPendek(d.bulan)}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-1 flex gap-4 text-[13px] font-bold">
        <span className="flex items-center gap-1.5 text-masuk"><span className="size-2.5 rounded-sm bg-masuk" />+ Uang Masuk</span>
        <span className="flex items-center gap-1.5 text-keluar"><span className="size-2.5 rounded-sm bg-keluar" />− Uang Keluar</span>
      </figcaption>
    </figure>
  );
}

export function KotakStat({
  label, nilai, sub, jenis,
}: { label: string; nilai: React.ReactNode; sub?: string; jenis?: "masuk" | "keluar" }) {
  const warna = jenis === "masuk" ? "bg-masuk-muda" : jenis === "keluar" ? "bg-keluar-muda" : "bg-kartu border border-garis";
  const fg = jenis === "masuk" ? "text-masuk" : jenis === "keluar" ? "text-keluar" : "text-tinta";
  return (
    <div className={`rounded-[14px] p-3.5 ${warna}`}>
      <div className={`flex items-center gap-1.5 text-sm font-bold ${fg}`}>
        {jenis && <Ikon nama={jenis} ukuran={18} tebal={2.2} />}
        {label}
      </div>
      <div className={`mt-1.5 text-lg font-extrabold ${fg}`}>{nilai}</div>
      {sub && <div className="text-xs text-redup">{sub}</div>}
    </div>
  );
}
