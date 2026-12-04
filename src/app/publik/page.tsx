import Link from "next/link";
import { Ikon } from "@/components/ikon";
import { Badge, Kartu, LabelKecil, tombol } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { ambilMasjid, daftarKegiatan, pengumumanAktif, petugasJumat } from "@/lib/data";
import { berlangsung, ringkasJadwal } from "@/lib/kegiatan";
import { bulanTahun, geserHari, hariIni, hariKe, hijriah, jam, keDate, rp, rpTanda, tglPanjang, tanggalWib } from "@/lib/format";
import { jadwalSholat, sholatBerikutnya } from "@/lib/sholat";

export const metadata = { title: "Halaman Jamaah" };

const HARI = ["SEN", "SEL", "RAB", "KAM", "JUM", "SAB", "AHAD"];

type Ringkasan = { masuk: number; keluar: number; saldo: number; dana: { nama: string; terikat: boolean; saldo: number }[]; diperbarui: string | null };

export default async function PublikPage() {
  const hari = hariIni();
  const supabase = await createClient();
  const [masjid, kegiatan, pengumuman, petugas, { data: ringkas }] = await Promise.all([
    ambilMasjid(), daftarKegiatan(), pengumumanAktif(hari), petugasJumat(hari, 1), supabase.rpc("ringkasan_publik"),
  ]);
  const kas = ringkas as Ringkasan | null;
  const waktu = jadwalSholat(hari, masjid.lat, masjid.lng, true);
  const berikut = sholatBerikutnya(waktu);

  // Kegiatan publik 7 hari ke depan: satu baris per kegiatan, pada kemunculan pertamanya.
  const pekan = Array.from({ length: 7 }, (_, i) => geserHari(hari, i));
  const agenda = kegiatan
    .filter((k) => k.publik)
    .map((k) => ({ k, t: pekan.find((t) => berlangsung(k, t)) }))
    .filter((x): x is { k: (typeof kegiatan)[number]; t: string } => !!x.t)
    .sort((a, b) => a.t.localeCompare(b.t));

  const keteranganAgenda = (k: (typeof kegiatan)[number], t: string) => {
    const p = k.jenis === "jumat" ? petugas.find((x) => x.tanggal === t) : undefined;
    if (p?.khatib) return [`Khatib ${p.khatib}`, p.imam && `Imam ${p.imam}`, p.muadzin && `Muadzin ${p.muadzin}`].filter(Boolean).join(" · ");
    return [ringkasJadwal(k), k.ulangi === "sekali" ? k.tempat : k.keterangan].filter(Boolean).join(" · ");
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="flex min-w-0 flex-col gap-4">
        <Kartu>
          <LabelKecil>Jadwal sholat hari ini</LabelKecil>
          <p className="mt-1 text-[15px] text-redup">{tglPanjang(hari)} · {hijriah(hari)}</p>
          <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {waktu.map((w) => {
              const ini = berikut?.nama === w.nama;
              return (
                <li key={w.nama} className={`flex flex-col items-center rounded-2xl px-1 py-3 text-center ${ini ? "bg-hijau text-white" : "bg-pasir"}`}>
                  <span className={`text-sm font-bold ${ini ? "text-hijau-pucat" : "text-redup"}`}>{w.nama}</span>
                  <span className="angka text-xl font-extrabold">{w.jam}</span>
                  {ini && <span className="mt-0.5 text-[11px] leading-tight font-semibold text-hijau-pucat">{berikut.sisa}</span>}
                </li>
              );
            })}
          </ul>
        </Kartu>

        {pengumuman.length > 0 && (
          <Kartu judul="Pengumuman">
            <ul className="flex flex-col gap-3">
              {pengumuman.map((p) => (
                <li key={p.id} className="rounded-2xl border-l-4 border-emas bg-white p-3.5">
                  <div className="font-extrabold">{p.judul}</div>
                  <p className="mt-0.5 text-[15px]">{p.isi}</p>
                  <p className="mt-1 text-sm text-redup">Diumumkan {tglPanjang(tanggalWib(p.created_at)).replace(/^\w+, /, "")}</p>
                </li>
              ))}
            </ul>
          </Kartu>
        )}

        <Kartu judul="Kegiatan pekan ini">
          <ul>
            {agenda.map(({ k, t }, i) => (
              <li key={k.id} className={`flex items-center gap-4 py-3 ${i ? "border-t border-garis-muda" : ""}`}>
                <span className={`flex size-14 shrink-0 flex-col items-center justify-center rounded-2xl ${t === hari ? "bg-hijau text-white" : "bg-emas-muda text-hijau"}`}>
                  <span className="text-[11px] font-extrabold tracking-wide">{HARI[hariKe(t) - 1]}</span>
                  <span className="text-xl leading-none font-extrabold">{keDate(t).getUTCDate()}</span>
                </span>
                <span className="min-w-0">
                  <span className="block font-extrabold">{k.nama}</span>
                  <span className="block text-sm text-redup">{keteranganAgenda(k, t)}</span>
                </span>
              </li>
            ))}
            {!agenda.length && <li className="text-redup">Belum ada kegiatan terjadwal pekan ini.</li>}
          </ul>
        </Kartu>
      </div>

      <div className="flex flex-col gap-4">
        {kas && (
          <Kartu>
            <h2 className="text-lg font-extrabold">Ringkasan kas {bulanTahun(hari).split(" ")[0]}</h2>
            {kas.diperbarui && (
              <p className="text-sm text-redup">Diperbarui {tglPanjang(tanggalWib(kas.diperbarui))}, {jam(kas.diperbarui)}</p>
            )}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-2xl bg-masuk-muda p-3">
                <div className="text-sm font-bold text-masuk">Uang Masuk</div>
                <div className="angka text-lg font-extrabold text-masuk">{rpTanda(kas.masuk, "masuk")}</div>
              </div>
              <div className="rounded-2xl bg-keluar-muda p-3">
                <div className="text-sm font-bold text-keluar">Uang Keluar</div>
                <div className="angka text-lg font-extrabold text-keluar">{rpTanda(kas.keluar, "keluar")}</div>
              </div>
            </div>
            <div className="mt-2 rounded-2xl bg-hijau p-4 text-white">
              <div className="text-sm text-hijau-pucat">Saldo seluruh dana</div>
              <div className="angka text-[28px] font-extrabold">{rp(kas.saldo)}</div>
            </div>
            <ul className="mt-3">
              {kas.dana.map((d, i) => (
                <li key={d.nama} className={`flex items-center justify-between gap-2 py-2.5 ${i ? "border-t border-garis-muda" : ""}`}>
                  <span className="flex items-center gap-2 font-semibold">{d.nama} {d.terikat && <Badge jenis="terikat" kecil />}</span>
                  <span className="angka font-extrabold">{rp(d.saldo)}</span>
                </li>
              ))}
            </ul>
          </Kartu>
        )}
        <p className="flex items-start gap-2 rounded-2xl bg-emas-muda p-3.5 text-[15px] font-semibold text-emas-teks">
          <Ikon nama="peringatan" ukuran={20} />
          Rekening resmi masjid hanya yang tercantum di halaman ini.
        </p>
        <p className="text-center text-sm text-redup">Dikelola pengurus DKM dengan Kelola Masjid</p>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-garis bg-kartu/95 p-4 backdrop-blur lg:static lg:col-span-2 lg:border-0 lg:bg-transparent lg:p-0">
        <Link href="/publik/qris" className={`${tombol.utama} mx-auto flex! w-full max-w-md`}>
          <Ikon nama="qris" ukuran={22} /> Infaq via QRIS
        </Link>
      </div>
    </div>
  );
}
