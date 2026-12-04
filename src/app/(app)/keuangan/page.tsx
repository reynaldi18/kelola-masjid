import Link from "next/link";
import { Ikon } from "@/components/ikon";
import { KepalaHalaman } from "@/components/kepala";
import { BarisTransaksi, Kosong, Peringatan, tombol } from "@/components/ui";
import { ambilMaster, daftarTransaksi, jumlahMenunggu, type Jenis, type Status } from "@/lib/data";
import {
  akhirBulan, bulanTahun, geserHari, hariIni, hijriahPendek, rp, rpTanda, tglPanjang,
} from "@/lib/format";

export const metadata = { title: "Keuangan" };

function str(v: string | string[] | undefined) {
  return typeof v === "string" && v ? v : undefined;
}

export default async function KeuanganPage({ searchParams }: PageProps<"/keuangan">) {
  const sp = await searchParams;
  const hari = hariIni();
  const bulan = /^\d{4}-\d{2}$/.test(str(sp.bulan) ?? "") ? str(sp.bulan)! : hari.slice(0, 7);
  const dari = `${bulan}-01`;
  const sampai = akhirBulan(dari);
  const jenis = (["masuk", "keluar"] as const).find((j) => j === sp.jenis) as Jenis | undefined;
  const status = sp.status === "menunggu" ? ("menunggu" as Status) : undefined;
  const dana = Number(sp.dana) || undefined;
  const kategori = Number(sp.kategori) || undefined;
  const akun = Number(sp.akun) || undefined;

  const [semua, master, menunggu] = await Promise.all([
    daftarTransaksi({ dari, sampai, dana, kategori, akun }),
    ambilMaster(),
    jumlahMenunggu(),
  ]);
  const disetujui = semua.filter((t) => t.status === "disetujui");
  const masuk = disetujui.filter((t) => t.jenis === "masuk").reduce((s, t) => s + t.nominal, 0);
  const keluar = disetujui.filter((t) => t.jenis === "keluar").reduce((s, t) => s + t.nominal, 0);
  const daftar = semua.filter((t) => (!jenis || t.jenis === jenis) && (!status || t.status === status));
  const nMenungguBulan = semua.filter((t) => t.status === "menunggu").length;

  const perTanggal = new Map<string, typeof daftar>();
  for (const t of daftar) perTanggal.set(t.tanggal, [...(perTanggal.get(t.tanggal) ?? []), t]);

  const q = (ubah: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const dasar = { bulan, jenis, status, dana: dana?.toString(), kategori: kategori?.toString(), akun: akun?.toString() };
    for (const [k, v] of Object.entries({ ...dasar, ...ubah })) if (v) p.set(k, v);
    return `/keuangan?${p}`;
  };
  const bulanLalu = geserHari(dari, -1).slice(0, 7);
  const bulanDepan = geserHari(sampai, 1).slice(0, 7);
  const chip = (aktif: boolean) =>
    `flex h-11 items-center gap-1.5 rounded-full border-[1.5px] px-4 text-[15px] font-bold whitespace-nowrap ${aktif ? "border-hijau bg-hijau text-white" : "border-garis bg-kartu"}`;

  return (
    <>
      <KepalaHalaman
        judul="Keuangan"
        aksi={
          <div className="hidden gap-2 lg:flex">
            <Link href="/keuangan/infaq-jumat" className={tombol.garis}>Infaq Jumat</Link>
            <Link href="/keuangan/catat" className={tombol.utama}>
              <Ikon nama="plus" ukuran={22} tebal={2.4} />
              Catat Transaksi
            </Link>
          </div>
        }
      >
        <div className="relative mt-4 flex items-center justify-between gap-2 rounded-2xl bg-white/10 p-1.5 lg:max-w-md lg:bg-kartu lg:ring-1 lg:ring-garis">
          <Link href={q({ bulan: bulanLalu })} aria-label="Bulan sebelumnya" className="flex size-11 items-center justify-center rounded-xl hover:bg-white/10 lg:hover:bg-garis-muda">
            <Ikon nama="kiri" ukuran={22} tebal={2.2} />
          </Link>
          <div className="text-center">
            <div className="text-[17px] font-extrabold">{bulanTahun(dari)}</div>
            <div className="text-xs opacity-80">{hijriahPendek(dari).replace(/^\d+ /, "")} – {hijriahPendek(sampai).replace(/^\d+ /, "")}</div>
          </div>
          {bulan < hari.slice(0, 7) ? (
            <Link href={q({ bulan: bulanDepan })} aria-label="Bulan berikutnya" className="flex size-11 items-center justify-center rounded-xl hover:bg-white/10 lg:hover:bg-garis-muda">
              <Ikon nama="kanan" ukuran={22} tebal={2.2} />
            </Link>
          ) : (
            <span className="size-11" />
          )}
        </div>
      </KepalaHalaman>

      <div className="mx-auto flex max-w-3xl flex-col gap-4 px-4 pt-4 lg:mx-0 lg:px-8">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-[14px] bg-masuk-muda p-3.5">
            <div className="flex items-center gap-1.5 text-sm font-bold text-masuk"><Ikon nama="masuk" ukuran={18} tebal={2.2} />Masuk</div>
            <div className="angka mt-1 text-lg font-extrabold text-masuk">{rpTanda(masuk, "masuk")}</div>
          </div>
          <div className="rounded-[14px] bg-keluar-muda p-3.5">
            <div className="flex items-center gap-1.5 text-sm font-bold text-keluar"><Ikon nama="keluar" ukuran={18} tebal={2.2} />Keluar</div>
            <div className="angka mt-1 text-lg font-extrabold text-keluar">{rpTanda(keluar, "keluar")}</div>
          </div>
        </div>

        <div className="lg:hidden">
          <Link href="/keuangan/infaq-jumat" className={`${tombol.garis} w-full`}>
            <Ikon nama="kotak" ukuran={22} />
            Input cepat Infaq Jumat
          </Link>
        </div>

        <nav aria-label="Saring jenis" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0">
          <Link href={q({ jenis: undefined, status: undefined })} className={chip(!jenis && !status)}>Semua</Link>
          <Link href={q({ jenis: "masuk", status: undefined })} className={chip(jenis === "masuk")}>+ Masuk</Link>
          <Link href={q({ jenis: "keluar", status: undefined })} className={chip(jenis === "keluar")}>− Keluar</Link>
          <Link href={q({ jenis: undefined, status: "menunggu" })} className={chip(!!status)}>
            Menunggu
            {menunggu.jumlah > 0 && (
              <span className={`rounded-full px-2 text-xs ${status ? "bg-white text-hijau" : "bg-tunggu text-white"}`}>{menunggu.jumlah}</span>
            )}
          </Link>
        </nav>

        <form className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
          <input type="hidden" name="bulan" value={bulan} />
          {jenis && <input type="hidden" name="jenis" value={jenis} />}
          {status && <input type="hidden" name="status" value={status} />}
          <select name="dana" defaultValue={dana ?? ""} aria-label="Dana" className="h-12 rounded-xl border-[1.5px] border-garis bg-kartu px-3 font-semibold">
            <option value="">Dana: Semua</option>
            {master.dana.map((d) => <option key={d.id} value={d.id}>{d.nama}</option>)}
          </select>
          <select name="kategori" defaultValue={kategori ?? ""} aria-label="Kategori" className="h-12 rounded-xl border-[1.5px] border-garis bg-kartu px-3 font-semibold">
            <option value="">Kategori: Semua</option>
            {master.kategori.map((k) => <option key={k.id} value={k.id}>{k.jenis === "masuk" ? "+" : "−"} {k.nama}</option>)}
          </select>
          <select name="akun" defaultValue={akun ?? ""} aria-label="Akun kas" className="h-12 rounded-xl border-[1.5px] border-garis bg-kartu px-3 font-semibold">
            <option value="">Akun: Semua</option>
            {master.akun.map((a) => <option key={a.id} value={a.id}>{a.nama}</option>)}
          </select>
          <button className="h-12 rounded-xl bg-hijau px-4 font-extrabold text-white">Terapkan</button>
        </form>

        {nMenungguBulan > 0 && !status && (
          <Peringatan judul={`${nMenungguBulan} pengeluaran belum mengurangi saldo`}>sampai disetujui Ketua.</Peringatan>
        )}

        {daftar.length === 0 ? (
          <Kosong judul="Belum ada transaksi" isi="Coba ganti filter atau bulan." />
        ) : (
          [...perTanggal.entries()].map(([tanggal, xs]) => (
            <section key={tanggal} className="rounded-[20px] border border-garis bg-kartu px-4">
              <h2 className="flex items-baseline justify-between gap-2 pt-3.5 pb-1">
                <span className="font-extrabold">{tglPanjang(tanggal)}</span>
                <span className="text-[13px] text-redup">{hijriahPendek(tanggal)}</span>
              </h2>
              {xs.map((t, i) => <BarisTransaksi key={t.id} t={t} garis={i > 0} denganKategori />)}
            </section>
          ))
        )}
        <p className="text-center text-xs text-redup">{daftar.length} transaksi · total disetujui bulan ini {rp(masuk - keluar)} bersih</p>
      </div>
    </>
  );
}
