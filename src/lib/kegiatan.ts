import type { Kegiatan } from "./data";
import { geserHari, hariKe } from "./format";

export type Jadwal = { tanggal: string; kegiatan: Kegiatan };

/** Apakah kegiatan berlangsung pada tanggal tertentu (memperhitungkan pengulangan). */
export function berlangsung(k: Kegiatan, iso: string): boolean {
  if (iso < k.mulai) return false;
  if (k.selesai && iso > k.selesai) return false;
  switch (k.ulangi) {
    case "sekali":
      return iso === k.mulai;
    case "harian":
      return true;
    case "mingguan":
      return (k.hari.length ? k.hari : [hariKe(k.mulai)]).includes(hariKe(iso));
    case "bulanan":
      return iso.slice(8, 10) === k.mulai.slice(8, 10);
  }
}

export function jadwalRentang(kegiatan: Kegiatan[], dari: string, hari: number): Jadwal[] {
  const out: Jadwal[] = [];
  for (let i = 0; i < hari; i++) {
    const t = geserHari(dari, i);
    for (const k of kegiatan) if (berlangsung(k, t)) out.push({ tanggal: t, kegiatan: k });
  }
  return out;
}

const HARI = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Ahad"];

/** "Senin–Kamis, 16.00" · "Ba'da Subuh" · "Sabtu, 19.30" */
export function ringkasJadwal(k: Kegiatan): string {
  if (k.ulangi === "mingguan" && k.hari.length > 1) {
    const urut = [...k.hari].sort();
    const beruntun = urut.every((h, i) => i === 0 || h === urut[i - 1] + 1);
    const nama = beruntun
      ? `${PANJANG[urut[0] - 1]}–${PANJANG[urut[urut.length - 1] - 1]}`
      : urut.map((h) => HARI[h - 1]).join(", ");
    return `${nama}, ${k.waktu}`;
  }
  return k.waktu;
}

const PANJANG = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Ahad"];
export const NAMA_HARI_SINGKAT = HARI;
