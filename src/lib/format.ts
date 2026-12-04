// Format Rupiah & tanggal (WIB) mengikuti sistem desain:
// Rp1.250.000 · "Jumat, 4 Des 2026" · tanggal Hijriah kecil.

export const ZONA = "Asia/Jakarta";
const MINUS = "−";

export function rp(n: number): string {
  const s = Math.abs(Math.round(n)).toLocaleString("id-ID");
  return (n < 0 ? MINUS : "") + "Rp" + s;
}

export function rpTanda(n: number, jenis: "masuk" | "keluar"): string {
  return (jenis === "masuk" ? "+" : MINUS) + rp(Math.abs(n));
}

/** Rp21,15 jt · Rp8 jt · Rp850 rb */
export function rpSingkat(n: number): string {
  if (Math.abs(n) >= 1_000_000) {
    const jt = n / 1_000_000;
    return "Rp" + jt.toLocaleString("id-ID", { maximumFractionDigits: 2 }) + " jt";
  }
  if (Math.abs(n) >= 1_000) return "Rp" + Math.round(n / 1000).toLocaleString("id-ID") + " rb";
  return rp(n);
}

export function angka(n: number): string {
  return n.toLocaleString("id-ID");
}

/** "2026-12-04" → Date pada pukul 12.00 WIB (aman untuk format tanggal). */
export function keDate(iso: string): Date {
  return new Date(`${iso.slice(0, 10)}T12:00:00+07:00`);
}

/** Tanggal (YYYY-MM-DD) di WIB dari sebuah timestamp; tanpa argumen: hari ini. */
export function tanggalWib(ts: Date | string = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONA }).format(typeof ts === "string" ? new Date(ts) : ts);
}

/** Tanggal hari ini di WIB, format YYYY-MM-DD. */
export function hariIni(): string {
  return tanggalWib();
}

export function geserHari(iso: string, hari: number): string {
  const d = keDate(iso);
  d.setUTCDate(d.getUTCDate() + hari);
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONA }).format(d);
}

export function awalBulan(iso: string): string {
  return iso.slice(0, 8) + "01";
}

export function akhirBulan(iso: string): string {
  const [y, m] = iso.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${iso.slice(0, 8)}${String(last).padStart(2, "0")}`;
}

/** 1 = Senin … 7 = Ahad */
export function hariKe(iso: string): number {
  const d = keDate(iso).getUTCDay();
  return d === 0 ? 7 : d;
}

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("id-ID", { timeZone: ZONA, ...o });

/** "Jumat, 4 Des 2026" */
export function tglPanjang(iso: string): string {
  const d = keDate(iso);
  return `${namaHari(iso)}, ${fmt({ day: "numeric", month: "short", year: "numeric" }).format(d).replace(".", "")}`;
}

/** "4 Des 2026" */
export function tgl(iso: string): string {
  return fmt({ day: "numeric", month: "short", year: "numeric" }).format(keDate(iso)).replace(".", "");
}

/** "4 Des" */
export function tglPendek(iso: string): string {
  return fmt({ day: "numeric", month: "short" }).format(keDate(iso)).replace(".", "");
}

/** "Desember 2026" */
export function bulanTahun(iso: string): string {
  return fmt({ month: "long", year: "numeric" }).format(keDate(iso));
}

/** "Des" */
export function bulanPendek(iso: string): string {
  return fmt({ month: "short" }).format(keDate(iso)).replace(".", "");
}

const HARI = ["Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
export function namaHari(iso: string): string {
  return HARI[keDate(iso).getUTCDay()];
}
export function hariSingkat(iso: string): string {
  const h = namaHari(iso);
  return h === "Ahad" ? "AHAD" : h.slice(0, 3).toUpperCase();
}

const BULAN_HIJRIAH = [
  "Muharram", "Safar", "Rabiul Awal", "Rabiul Akhir", "Jumadil Awal", "Jumadil Akhir",
  "Rajab", "Sya'ban", "Ramadhan", "Syawal", "Dzulqa'dah", "Dzulhijjah",
];

function bagianHijriah(iso: string) {
  const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
    timeZone: ZONA, day: "numeric", month: "numeric", year: "numeric",
  }).formatToParts(keDate(iso));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value.replace(/\D/g, "") ?? 0);
  return { hari: get("day"), bulan: get("month"), tahun: get("year") };
}

/** "24 Jumadil Akhir 1448 H" */
export function hijriah(iso: string): string {
  const h = bagianHijriah(iso);
  return `${h.hari} ${BULAN_HIJRIAH[h.bulan - 1]} ${h.tahun} H`;
}

/** "24 Jum. Akhir 1448" */
export function hijriahPendek(iso: string): string {
  const h = bagianHijriah(iso);
  const b = BULAN_HIJRIAH[h.bulan - 1].replace("Jumadil", "Jum.").replace("Rabiul", "Rab.");
  return `${h.hari} ${b} ${h.tahun}`;
}

export function hariHijriah(iso: string): number {
  return bagianHijriah(iso).hari;
}

/** "12.50" */
export function jam(d: Date | string): string {
  return new Intl.DateTimeFormat("id-ID", { timeZone: ZONA, hour: "2-digit", minute: "2-digit", hour12: false })
    .format(typeof d === "string" ? new Date(d) : d)
    .replace(":", ".");
}

export function inisial(nama: string): string {
  const semua = nama.split(/\s+/).filter(Boolean);
  const tanpaGelar = nama
    .replace(/^((H|Hj|Ir|Dr|Ust|Ustadzah|Ibu|Pak)\.?\s+)+/i, "")
    .split(/\s+/)
    .filter(Boolean);
  // "H. Sobari" → "HS": kalau tinggal satu kata, pakai gelar sebagai huruf pertama.
  const kata = tanpaGelar.length >= 2 ? tanpaGelar : semua.slice(-2);
  return ((kata[0]?.[0] ?? "") + (kata[1]?.[0] ?? "")).toUpperCase();
}

export function persen(a: number, b: number): number {
  return b <= 0 ? 0 : Math.round((a / b) * 100);
}
