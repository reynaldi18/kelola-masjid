import { CalculationParameters, Coordinates, Madhab, PrayerTimes } from "adhan";
import { jam, keDate } from "./format";

export type Waktu = { nama: string; jam: string; at: Date };

// Kriteria Kemenag RI: Subuh 20°, Isya 18°, ihtiyat +2 menit.
function parameter() {
  const p = new CalculationParameters("Other", 20, 18);
  p.madhab = Madhab.Shafi;
  p.adjustments = { fajr: 2, sunrise: -2, dhuhr: 2, asr: 2, maghrib: 2, isha: 2 };
  return p;
}

export function jadwalSholat(iso: string, lat: number, lng: number, denganTerbit = false): Waktu[] {
  const t = new PrayerTimes(new Coordinates(lat, lng), keDate(iso), parameter());
  const daftar: [string, Date][] = [
    ["Subuh", t.fajr],
    ...(denganTerbit ? ([["Terbit", t.sunrise]] as [string, Date][]) : []),
    ["Dzuhur", t.dhuhr],
    ["Ashar", t.asr],
    ["Maghrib", t.maghrib],
    ["Isya", t.isha],
  ];
  return daftar.map(([nama, at]) => ({ nama, jam: jam(at), at }));
}

/** Waktu sholat berikutnya (bukan Terbit) dan sisa menitnya. */
export function sholatBerikutnya(waktu: Waktu[], sekarang = new Date()) {
  const wajib = waktu.filter((w) => w.nama !== "Terbit");
  const next = wajib.find((w) => w.at > sekarang);
  if (!next) return null;
  const menit = Math.round((next.at.getTime() - sekarang.getTime()) / 60000);
  const sisa = menit >= 60 ? `${Math.floor(menit / 60)} jam ${menit % 60} menit lagi` : `${menit} menit lagi`;
  return { ...next, menit, sisa };
}
