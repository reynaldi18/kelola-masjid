import Link from "next/link";
import { Ikon, PolaGeometris } from "@/components/ikon";
import { BarisDana, BarisTransaksi, GrafikTren, Kartu, Kosong, LabelKecil, tombol } from "@/components/ui";
import {
  ambilMasjid, daftarKegiatan, daftarTransaksi, infaqJumatTerakhir, jumlahMenunggu, pengurusSaya,
  petugasJumat, ringkasanPeriode, trenBulanan,
} from "@/lib/data";
import {
  awalBulan, bulanTahun, geserHari, hariIni, hariSingkat, hijriah, jam, keDate, rp, rpTanda, tglPanjang, tglPendek,
} from "@/lib/format";
import { jadwalRentang, ringkasJadwal } from "@/lib/kegiatan";
import { jadwalSholat, sholatBerikutnya } from "@/lib/sholat";
import { sapaan } from "@/lib/sapaan";

export const metadata = { title: "Beranda" };

export default async function BerandaPage() {
  const hari = hariIni();
  const [saya, masjid, dana, menunggu, infaq, tren, petugas, kegiatan, terakhir, bulanIni] = await Promise.all([
    pengurusSaya(), ambilMasjid(), ringkasanPeriode(awalBulan(hari), hari), jumlahMenunggu(), infaqJumatTerakhir(hari),
    trenBulanan(hari, 6), petugasJumat(hari, 1), daftarKegiatan(), daftarTransaksi({ batas: 5 }),
    daftarTransaksi({ dari: awalBulan(hari), sampai: hari }),
  ]);

  const total = dana.reduce((s, d) => s + d.saldo_akhir, 0);
  const masuk = dana.reduce((s, d) => s + d.masuk, 0);
  const keluar = dana.reduce((s, d) => s + d.keluar, 0);
  const nMasuk = bulanIni.filter((t) => t.jenis === "masuk" && t.status === "disetujui").length;
  const nKeluar = bulanIni.filter((t) => t.jenis === "keluar" && t.status === "disetujui").length;
  const waktu = jadwalSholat(hari, masjid.lat, masjid.lng);
  const berikut = sholatBerikutnya(waktu);
  const ij = infaq[0];
  const pj = petugas[0];
  const dekat = jadwalRentang(kegiatan.filter((k) => k.jenis !== "jumat"), geserHari(hari, 1), 10).slice(0, 3);
  const bulanTerakhir = tren.at(-1);
  const surplus = bulanTerakhir ? bulanTerakhir.masuk - bulanTerakhir.keluar : 0;

  return (
    <>
      {/* Kepala mobile */}
      <header className="relative overflow-hidden bg-hijau px-4 pt-5 pb-24 text-white lg:hidden">
        <PolaGeometris id="pola-beranda" />
        <div className="relative flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-[10px] bg-emas">
            <Ikon nama="logo" ukuran={24} warna="#0F4C3A" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate font-extrabold">{masjid.nama}</div>
            <div className="text-[13px] text-hijau-pucat">{masjid.alamat}{masjid.kota ? `, ${masjid.kota.replace("Kota ", "")}` : ""}</div>
          </div>
          <form action="/keluar" method="post">
            <button aria-label="Keluar" className="flex size-11 items-center justify-center rounded-xl hover:bg-white/10">
              <Ikon nama="keluarAkun" ukuran={22} />
            </button>
          </form>
        </div>
        <h1 className="relative mt-5 text-[22px] font-extrabold">Assalamu&apos;alaikum, {sapaan(saya.nama)}</h1>
        <p className="relative mt-0.5 text-[15px] text-hijau-pucat">
          {tglPanjang(hari)} · {hijriah(hari)}
        </p>
      </header>

      {/* Kepala desktop */}
      <header className="hidden items-start justify-between gap-4 px-8 pt-8 pb-2 lg:flex">
        <div>
          <h1 className="text-[28px] font-extrabold">Assalamu&apos;alaikum, {sapaan(saya.nama)}</h1>
          <p className="mt-1 text-[15px] text-redup">
            {tglPanjang(hari)} · {hijriah(hari)}
          </p>
        </div>
        <Link href="/keuangan/catat" className={tombol.utama}>
          <Ikon nama="plus" ukuran={22} tebal={2.4} />
          Catat Transaksi
        </Link>
      </header>

      <div className="-mt-20 flex flex-col gap-4 px-4 lg:mt-0 xl:grid xl:grid-cols-[minmax(0,1fr)_360px] xl:items-start lg:gap-5 lg:px-8 lg:pt-4">
        {/* Kolom kiri */}
        <div className="contents xl:flex xl:flex-col xl:gap-5">
          {saya.peran === "admin" && menunggu.jumlah > 0 && (
            <Link
              href="/keuangan/persetujuan"
              className="order-2 flex items-center gap-3 rounded-2xl border border-[#E9CF94] bg-tunggu-muda p-3.5 text-tunggu xl:order-none"
            >
              <span className="flex size-11 items-center justify-center rounded-xl bg-white/60">
                <Ikon nama="jam" ukuran={24} tebal={2} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-extrabold">{menunggu.jumlah} pengeluaran menunggu persetujuan</span>
                <span className="block text-sm">Total {rp(menunggu.total)} · perlu keputusan Ketua</span>
              </span>
              <span className="flex h-11 items-center rounded-xl bg-tunggu px-3.5 text-[15px] font-extrabold text-white">Tinjau</span>
            </Link>
          )}

          <div className="order-3 grid grid-cols-2 gap-3 xl:order-none 2xl:grid-cols-4">
            <div className="col-span-2 rounded-[20px] border border-garis bg-kartu p-4 2xl:col-span-1">
              <LabelKecil>Saldo Total</LabelKecil>
              <div className="angka mt-1 text-[34px] leading-tight font-extrabold tracking-tight text-hijau 2xl:text-[26px]">{rp(total)}</div>
              <div className="mt-0.5 text-[13px] text-redup">Semua dana · per {tglPendek(hari)}</div>
            </div>
            <div className="rounded-[20px] bg-masuk-muda p-4">
              <div className="flex items-center gap-1.5 text-sm font-bold text-masuk"><Ikon nama="masuk" ukuran={18} tebal={2.2} />Uang Masuk</div>
              <div className="angka mt-1.5 text-lg font-extrabold text-masuk">{rpTanda(masuk, "masuk")}</div>
              <div className="text-xs text-redup">{bulanTahun(hari)} · {nMasuk} transaksi</div>
            </div>
            <div className="rounded-[20px] bg-keluar-muda p-4">
              <div className="flex items-center gap-1.5 text-sm font-bold text-keluar"><Ikon nama="keluar" ukuran={18} tebal={2.2} />Uang Keluar</div>
              <div className="angka mt-1.5 text-lg font-extrabold text-keluar">{rpTanda(keluar, "keluar")}</div>
              <div className="text-xs text-redup">
                {bulanTahun(hari)} · {nKeluar} transaksi{menunggu.jumlah ? ` · ${menunggu.jumlah} menunggu` : ""}
              </div>
            </div>
            <div className="col-span-2 rounded-[20px] border border-garis bg-kartu p-4 2xl:col-span-1">
              <LabelKecil>Infaq Jumat terakhir</LabelKecil>
              {ij ? (
                <>
                  <div className="angka mt-1 text-[22px] font-extrabold">{rp(ij.kotak_amal + ij.qris)}</div>
                  <div className="text-[13px] text-redup">
                    {tglPanjang(ij.tanggal)}{ij.tanggal === hari ? " · hari ini" : ""}
                  </div>
                  <div className="mt-1 text-[13px] text-redup">
                    Kotak amal <b className="angka text-tinta">{rp(ij.kotak_amal)}</b> · QRIS <b className="angka text-tinta">{rp(ij.qris)}</b>
                  </div>
                  <Link href={`/keuangan/infaq-jumat/${ij.tanggal}`} className="mt-2 flex min-h-11 items-center gap-1.5 text-[15px] font-bold text-hijau">
                    <Ikon nama="bagikan" ukuran={18} />
                    Bagikan laporan Jumat
                  </Link>
                </>
              ) : (
                <Link href="/keuangan/infaq-jumat" className="mt-2 flex min-h-11 items-center gap-1.5 font-bold text-hijau">
                  <Ikon nama="plus" ukuran={18} /> Catat Infaq Jumat
                </Link>
              )}
            </div>
          </div>

          <Kartu judul="Uang Masuk vs Uang Keluar" className="order-5 xl:order-none">
            <GrafikTren data={tren} />
            {bulanTerakhir && (
              <p className="mt-2 text-sm text-redup">
                {bulanTahun(bulanTerakhir.bulan).split(" ")[0]} sejauh ini:{" "}
                <b className={surplus >= 0 ? "text-masuk" : "text-keluar"}>
                  {surplus >= 0 ? "surplus " : "defisit "}{rpTanda(Math.abs(surplus), surplus >= 0 ? "masuk" : "keluar")}
                </b>
              </p>
            )}
          </Kartu>

          <Kartu judul="Transaksi terakhir" aksi={{ href: "/keuangan", label: "Lihat semua" }} className="order-7 xl:order-none">
            {terakhir.length ? (
              <div className="-mt-1">
                {terakhir.map((t, i) => <BarisTransaksi key={t.id} t={t} garis={i > 0} />)}
              </div>
            ) : (
              <Kosong judul="Belum ada transaksi" isi="Catatan pertama bisa dimulai dari Infaq Jumat." aksi={{ href: "/keuangan/infaq-jumat", label: "Catat sekarang" }} />
            )}
          </Kartu>
        </div>

        {/* Kolom kanan */}
        <div className="contents xl:flex xl:flex-col xl:gap-5">
          <section className="order-1 rounded-[20px] border border-garis bg-kartu p-4 xl:order-none">
            {berikut ? (
              <div className="flex items-end justify-between gap-3">
                <div>
                  <LabelKecil>Sholat berikutnya</LabelKecil>
                  <div className="mt-1 text-[26px] font-extrabold text-hijau">
                    {berikut.nama} <span className="angka">{berikut.jam}</span>
                  </div>
                  <div className="text-sm font-semibold text-emas-teks">{berikut.sisa}</div>
                </div>
                <div className="text-right text-xs text-redup">Waktu {masjid.kota?.replace("Kota ", "") ?? "setempat"} (WIB)</div>
              </div>
            ) : (
              <LabelKecil>Jadwal sholat hari ini</LabelKecil>
            )}
            <ol className="mt-3 grid grid-cols-5 gap-1 text-center">
              {waktu.map((w) => {
                const aktif = berikut?.nama === w.nama;
                return (
                  <li key={w.nama} className={`rounded-xl py-2 ${aktif ? "bg-hijau text-white" : "bg-pasir"}`}>
                    <div className={`text-xs font-bold ${aktif ? "text-hijau-pucat" : "text-redup"}`}>{w.nama}</div>
                    <div className="angka text-[15px] font-extrabold">{w.jam}</div>
                  </li>
                );
              })}
            </ol>
          </section>

          <Kartu judul="Saldo per Dana" aksi={{ href: "/laporan", label: "Rincian" }} className="order-4 xl:order-none">
            <div className="-mt-1">
              {dana.map((d, i) => (
                <BarisDana key={d.dana_id} nama={d.nama} deskripsi={d.deskripsi} terikat={d.terikat} saldo={d.saldo_akhir} total={total} garis={i > 0} />
              ))}
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-[13px] text-redup">
              <Ikon nama="gembok" ukuran={14} />
              Dana Terikat hanya boleh dipakai sesuai peruntukannya.
            </p>
          </Kartu>

          <Kartu judul="Pekan ini" aksi={{ href: "/kegiatan", label: "Jadwal" }} className="order-6 xl:order-none">
            {pj && (
              <div className="rounded-2xl bg-hijau-muda p-3.5">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-hijau">Petugas Jumat</span>
                  <span className="text-[13px] font-bold text-hijau">
                    {pj.tanggal === hari ? "Hari ini · " : ""}{tglPendek(pj.tanggal)}
                  </span>
                </div>
                <dl className="mt-2 grid grid-cols-3 gap-2">
                  {([["Khatib", pj.khatib], ["Imam", pj.imam], ["Muadzin", pj.muadzin]] as const).map(([l, v]) => (
                    <div key={l}>
                      <dt className="text-xs text-redup">{l}</dt>
                      <dd className="text-sm leading-snug font-bold">{v ?? "—"}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
            <LabelKecil className="mt-4 mb-1">Kegiatan terdekat</LabelKecil>
            <ul>
              {dekat.map(({ tanggal, kegiatan: k }, i) => (
                <li key={k.id + tanggal} className={`flex items-center gap-3 py-2.5 ${i ? "border-t border-garis-muda" : ""}`}>
                  <span className="flex w-12 shrink-0 flex-col items-center rounded-xl bg-emas-muda py-1 text-emas-teks">
                    <span className="text-[11px] font-extrabold">{hariSingkat(tanggal)}</span>
                    <span className="text-lg leading-tight font-extrabold">{keDate(tanggal).getUTCDate()}</span>
                  </span>
                  <span className="min-w-0">
                    <span className="block font-bold">{k.nama}</span>
                    <span className="block text-sm text-redup">
                      {ringkasJadwal(k)}{k.tempat ? ` · ${k.tempat}` : ""}
                    </span>
                  </span>
                </li>
              ))}
              {!dekat.length && <li className="py-2 text-sm text-redup">Belum ada kegiatan terjadwal.</li>}
            </ul>
          </Kartu>
        </div>
      </div>
      <p className="mt-4 px-4 text-center text-xs text-redup lg:px-8">Diperbarui pukul {jam(new Date())} WIB</p>
    </>
  );
}
