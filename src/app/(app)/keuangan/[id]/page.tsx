import { notFound } from "next/navigation";
import { PanelBatal, PanelKeputusan } from "./keputusan";
import { KepalaHalaman } from "@/components/kepala";
import { Badge, IkonKategori, Kartu, LabelKecil, Peringatan } from "@/components/ui";
import { ambilTransaksi, daftarTransaksi, pengurusSaya, ringkasanPeriode, urlBukti } from "@/lib/data";
import { hariIni, jam, persen, rp, rpTanda, tglPanjang, tanggalWib } from "@/lib/format";

export const metadata = { title: "Detail Transaksi" };

export default async function DetailTransaksi({ params, searchParams }: PageProps<"/keuangan/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const [t, saya] = await Promise.all([ambilTransaksi(id), pengurusSaya()]);
  if (!t) notFound();

  const hari = hariIni();
  const [bukti, saldo, antrian] = await Promise.all([
    urlBukti(t.bukti_path),
    ringkasanPeriode(hari, hari),
    t.status === "menunggu" ? daftarTransaksi({ status: "menunggu" }) : Promise.resolve([]),
  ]);
  const danaSaldo = saldo.find((d) => d.dana_id === t.dana.id)?.saldo_akhir ?? 0;
  const urutan = [...antrian].reverse().findIndex((x) => x.id === t.id) + 1;
  const menunggu = t.status === "menunggu";
  const bisaPutuskan = menunggu && saya.peran === "admin";
  const bisaBatal = (t.status === "disetujui" || menunggu) && (saya.peran === "admin" || saya.peran === "bendahara");
  const pdf = t.bukti_path?.endsWith(".pdf");

  const judul = menunggu ? "Persetujuan Pengeluaran" : t.jenis === "masuk" ? "Uang Masuk" : "Uang Keluar";
  const sub = menunggu && antrian.length ? `${urutan} dari ${antrian.length} menunggu` : undefined;

  return (
    <>
      <KepalaHalaman judul={judul} sub={sub} kembali="/keuangan" />
      <div className="mx-auto flex max-w-xl flex-col gap-4 px-4 pt-4 lg:mx-0 lg:px-8">
        {sp.baru && (
          <div role="status" className="flex items-center gap-3 rounded-2xl bg-hijau p-4 text-white">
            <span className="flex size-8 items-center justify-center rounded-full bg-emas text-hijau-gelap">✓</span>
            <div>
              <div className="font-extrabold">{menunggu ? "Terkirim ke Ketua DKM" : "Transaksi tersimpan"}</div>
              <div className="text-sm text-hijau-pucat">{rpTanda(t.nominal, t.jenis)} · Dana {t.dana.nama}</div>
            </div>
          </div>
        )}
        {sp.diputuskan && (
          <div role="status" className="rounded-2xl bg-hijau p-4 font-extrabold text-white">
            Keputusan tersimpan{menunggu ? " — berikutnya:" : "."}
          </div>
        )}

        <Kartu>
          <div className="flex items-start gap-3">
            <IkonKategori ikon={t.kategori.ikon} jenis={t.jenis} ukuran={52} />
            <div className="min-w-0 flex-1">
              <h2 className="text-xl font-extrabold">{t.judul}</h2>
              <div className="mt-1.5"><Badge jenis={t.status} /></div>
            </div>
          </div>
          <div className={`angka mt-4 text-[34px] font-extrabold ${t.jenis === "masuk" ? "text-masuk" : "text-keluar"}`}>
            {rpTanda(t.nominal, t.jenis)}
          </div>
          {t.pembuat && (
            <p className="text-sm text-redup">
              Dicatat oleh <b className="text-tinta">{t.pembuat.nama}</b>{t.pembuat.jabatan ? ` · ${t.pembuat.jabatan}` : ""}
            </p>
          )}
          <dl className="mt-4 divide-y divide-garis-muda border-t border-garis-muda">
            {[
              ["Tanggal", tglPanjang(t.tanggal)],
              ["Kategori", t.kategori.nama],
              ["Dana", `${t.dana.nama}${t.dana.terikat ? " (terikat)" : ""}`],
              ["Akun Kas", t.akun.nama],
              [t.jenis === "masuk" ? "Dari" : "Dibayar ke", t.pihak],
              ["Keterangan", t.keterangan],
            ].filter(([, v]) => v).map(([l, v]) => (
              <div key={l} className="flex justify-between gap-4 py-3">
                <dt className="text-redup">{l}</dt>
                <dd className="text-right font-bold">{v}</dd>
              </div>
            ))}
          </dl>
        </Kartu>

        {t.bukti_path && (
          <Kartu judul="Foto nota">
            {bukti ? (
              pdf ? (
                <a href={bukti} target="_blank" rel="noreferrer" className="font-bold text-hijau underline">Buka nota (PDF)</a>
              ) : (
                <a href={bukti} target="_blank" rel="noreferrer" aria-label="Perbesar foto nota">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={bukti} alt={`Nota ${t.judul}`} className="max-h-96 w-full rounded-xl border border-garis object-contain" />
                </a>
              )
            ) : (
              <p className="text-redup">Foto nota tidak bisa dimuat.</p>
            )}
          </Kartu>
        )}

        {menunggu && (
          <Kartu judul={`Dampak ke Dana ${t.dana.nama}`}>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <LabelKecil>Sekarang</LabelKecil>
                <div className="angka text-xl font-extrabold">{rp(danaSaldo)}</div>
              </div>
              <div>
                <LabelKecil>Setelah disetujui</LabelKecil>
                <div className={`angka text-xl font-extrabold ${danaSaldo - t.nominal < 0 ? "text-keluar" : "text-hijau"}`}>
                  {rp(danaSaldo - t.nominal)}
                </div>
              </div>
            </div>
            <p className="mt-2 text-sm text-redup">
              Memakai {persen(t.nominal, danaSaldo)}% Dana {t.dana.nama} · {t.dana.terikat ? "dana terikat" : "bukan dana terikat"}
            </p>
          </Kartu>
        )}

        <Kartu judul="Riwayat">
          <ol className="flex flex-col gap-3 border-l-2 border-garis pl-4">
            <li>
              <div className="font-bold">Dicatat {t.pembuat?.nama ? `oleh ${t.pembuat.nama}` : ""}</div>
              <div className="text-sm text-redup">{tglPanjang(tanggalWib(t.created_at))} · {jam(t.created_at)}</div>
            </li>
            {menunggu && <li className="font-bold text-tunggu">Menunggu keputusan Ketua DKM</li>}
            {t.diputuskan_pada && t.status !== "menunggu" && (
              <li>
                <div className="font-bold">
                  {t.status === "disetujui" ? "Disetujui" : t.status === "ditolak" ? "Ditolak" : "Dibatalkan"}
                  {t.pemutus ? ` oleh ${t.pemutus.nama}` : ""}
                </div>
                <div className="text-sm text-redup">{tglPanjang(tanggalWib(t.diputuskan_pada))} · {jam(t.diputuskan_pada)}</div>
                {t.alasan && <div className="mt-1 text-[15px]">“{t.alasan}”</div>}
              </li>
            )}
          </ol>
        </Kartu>

        {bisaPutuskan && <PanelKeputusan id={t.id} />}
        {menunggu && !bisaPutuskan && (
          <Peringatan judul="Menunggu keputusan Ketua DKM">saldo belum berkurang.</Peringatan>
        )}
        {bisaBatal && !bisaPutuskan && <PanelBatal id={t.id} />}
      </div>
    </>
  );
}
