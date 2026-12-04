import Link from "next/link";
import { hapusJamaah } from "./actions";
import { FormJamaah } from "./form";
import { Ikon } from "@/components/ikon";
import { KepalaHalaman } from "@/components/kepala";
import { TombolHapus } from "@/components/tombol-hapus";
import { Kartu, Kosong, LabelKecil, tombol } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { pengurusSaya, type Jamaah } from "@/lib/data";
import { awalBulan, bulanTahun, hariIni, inisial, tanggalWib } from "@/lib/format";

export const metadata = { title: "Jamaah" };

const TAG_WARNA: Record<string, string> = {
  "Donatur tetap": "bg-emas-muda text-emas-teks",
  Relawan: "bg-hijau-muda text-hijau",
  Remaja: "bg-[#E4ECF6] text-[#1F4A7A]",
};
const warnaTag = (t: string) => TAG_WARNA[t] ?? "bg-garis-muda text-tinta";

/** 0812-2000-4410 → 0812-2xxx-4410 */
const samarkan = (hp: string) => hp.replace(/^(\d{4}-?\d)\d{3}/, "$1xxx");
const waLink = (hp: string) => `https://wa.me/${hp.replace(/\D/g, "").replace(/^0/, "62")}`;
const alamatSingkat = (j: Jamaah) =>
  [j.rt_rw && `RT ${j.rt_rw.replace("/", "/RW ")}`, j.kelurahan && `Kel. ${j.kelurahan}`].filter(Boolean).join(", ") || j.alamat || "—";

function TagChip({ t }: { t: string }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-[13px] font-bold whitespace-nowrap ${warnaTag(t)}`}>{t}</span>;
}

export default async function JamaahPage({ searchParams }: PageProps<"/jamaah">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const tagAktif = typeof sp.tag === "string" ? sp.tag : "";
  const mode = sp.mode === "tambah" || sp.mode === "ubah" ? sp.mode : null;
  const idDipilih = typeof sp.id === "string" ? sp.id : null;

  const supabase = await createClient();
  const [saya, { data }] = await Promise.all([pengurusSaya(), supabase.from("jamaah").select("*").order("nama")]);
  const semua = (data ?? []) as Jamaah[];
  const bisaUbah = saya.peran === "admin" || saya.peran === "sekretaris";

  const hitungTag = new Map<string, number>();
  for (const j of semua) for (const t of j.tag) hitungTag.set(t, (hitungTag.get(t) ?? 0) + 1);
  const tags = [...hitungTag.entries()].sort((a, b) => b[1] - a[1]);
  const baruBulanIni = semua.filter((j) => tanggalWib(j.created_at) >= awalBulan(hariIni())).length;

  const kata = q.toLowerCase();
  const tampil = semua.filter(
    (j) =>
      (!tagAktif || j.tag.includes(tagAktif)) &&
      (!kata || [j.nama, j.hp, j.alamat, j.kelurahan, j.peran].some((x) => x?.toLowerCase().includes(kata))),
  );
  const dipilih = idDipilih ? semua.find((j) => j.id === idDipilih) : undefined;

  const tautan = (ubah: Record<string, string | null>) => {
    const p = new URLSearchParams();
    const nilai = { q, tag: tagAktif, ...ubah };
    for (const [k, v] of Object.entries(nilai)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/jamaah?${s}` : "/jamaah";
  };
  const chip = (aktif: boolean) =>
    `flex h-11 items-center gap-2 rounded-full border-[1.5px] px-4 text-[15px] font-bold whitespace-nowrap ${aktif ? "border-hijau bg-hijau text-white" : "border-garis bg-kartu"}`;

  const panel = mode ? (
    <Kartu judul={mode === "ubah" && dipilih ? `Ubah data ${dipilih.nama}` : "Tambah jamaah"}>
      <FormJamaah j={mode === "ubah" ? dipilih : undefined} tagTersedia={tags.map(([t]) => t)} />
    </Kartu>
  ) : dipilih ? (
    <Kartu>
      <div className="flex items-start gap-3">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-emas-muda text-lg font-extrabold text-hijau">{inisial(dipilih.nama)}</span>
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-extrabold">{dipilih.nama}</h2>
          <p className="text-sm text-redup">Jamaah sejak {bulanTahun(tanggalWib(dipilih.created_at))}</p>
        </div>
        <Link href={tautan({ id: null })} aria-label="Tutup detail" className="flex size-11 items-center justify-center rounded-xl text-redup hover:bg-garis-muda">
          <Ikon nama="x" ukuran={20} tebal={2.2} />
        </Link>
      </div>
      <dl className="mt-4 flex flex-col gap-3.5">
        <div>
          <LabelKecil>Tag</LabelKecil>
          <dd className="mt-1 flex flex-wrap gap-1.5">{dipilih.tag.length ? dipilih.tag.map((t) => <TagChip key={t} t={t} />) : <span className="text-redup">Tanpa tag</span>}</dd>
        </div>
        <div>
          <LabelKecil>Nomor HP</LabelKecil>
          <dd className="angka mt-0.5 text-lg font-bold">{dipilih.hp ?? "—"}</dd>
        </div>
        <div>
          <LabelKecil>Alamat</LabelKecil>
          <dd className="mt-0.5">{[dipilih.alamat, alamatSingkat(dipilih)].filter((x) => x && x !== "—").join(", ") || "—"}</dd>
        </div>
        {dipilih.peran && (
          <div>
            <LabelKecil>Peran</LabelKecil>
            <dd className="mt-0.5 font-semibold">{dipilih.peran}</dd>
          </div>
        )}
        {dipilih.catatan && (
          <div>
            <LabelKecil>Catatan</LabelKecil>
            <dd className="mt-0.5">{dipilih.catatan}</dd>
          </div>
        )}
      </dl>
      <div className="mt-4 rounded-2xl bg-pasir p-3.5 text-sm text-redup">
        <div className="mb-1 flex items-center gap-1.5 font-extrabold text-tinta"><Ikon nama="gembok" ukuran={16} /> Catatan donasi</div>
        Nominal donasi per orang hanya terlihat oleh Bendahara & Ketua. Di laporan publik, nama tidak ditampilkan.
      </div>
      <div className="mt-4 flex flex-col gap-2">
        {dipilih.hp && (
          <a href={waLink(dipilih.hp)} target="_blank" rel="noopener noreferrer" className={tombol.utama}>
            <Ikon nama="wa" ukuran={22} /> Hubungi via WhatsApp
          </a>
        )}
        {bisaUbah && (
          <div className="flex gap-2">
            <Link href={tautan({ id: dipilih.id, mode: "ubah" })} className={`${tombol.garis} flex-1`}>Ubah data</Link>
            <form action={hapusJamaah}>
              <input type="hidden" name="id" value={dipilih.id} />
              <TombolHapus pesan={`Hapus data ${dipilih.nama}? Tindakan ini tidak bisa diurungkan.`} label={`Hapus ${dipilih.nama}`} className={tombol.bahaya}>Hapus</TombolHapus>
            </form>
          </div>
        )}
      </div>
    </Kartu>
  ) : null;

  return (
    <>
      <KepalaHalaman
        judul="Data Jamaah"
        sub={`${semua.length} jamaah terdaftar · ${baruBulanIni} baru bulan ini`}
        aksi={bisaUbah && (
          <Link href={tautan({ mode: "tambah" })} className={`${tombol.kecil} max-lg:bg-white max-lg:text-hijau`}>
            <Ikon nama="plus" ukuran={20} tebal={2.4} /> Tambah jamaah
          </Link>
        )}
      />
      <div className="grid gap-4 px-4 pt-4 lg:px-8 xl:grid-cols-[minmax(0,1fr)_400px]">
        {panel && <div className="xl:order-2">{panel}</div>}
        <div className="flex min-w-0 flex-col gap-3 xl:order-1">
          <form action="/jamaah" role="search" className="flex h-13 items-center gap-2 rounded-2xl border-[1.5px] border-garis bg-white px-4 focus-within:border-hijau">
            <Ikon nama="cari" ukuran={20} warna="var(--color-redup)" />
            {tagAktif && <input type="hidden" name="tag" value={tagAktif} />}
            <input name="q" defaultValue={q} placeholder="Cari jamaah" aria-label="Cari jamaah" className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none" />
          </form>
          <nav aria-label="Saring tag" className="-mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0">
            <Link href={tautan({ tag: null })} className={chip(!tagAktif)}>
              Semua <span className="angka text-sm opacity-75">{semua.length}</span>
            </Link>
            {tags.map(([t, n]) => (
              <Link key={t} href={tautan({ tag: t })} className={chip(tagAktif === t)}>
                {t} <span className="angka text-sm opacity-75">{n}</span>
              </Link>
            ))}
          </nav>

          <Kartu className="p-0! sm:p-0!">
            {tampil.length ? (
              <>
                <div className="hidden grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_160px] gap-3 border-b border-garis px-5 py-3 text-[13px] font-extrabold tracking-wide text-redup uppercase md:grid">
                  <span>Nama</span><span>Tag</span><span>Nomor HP</span>
                </div>
                <ul>
                  {tampil.map((j, i) => (
                    <li key={j.id}>
                      <Link
                        href={tautan({ id: j.id })} aria-current={j.id === idDipilih ? "true" : undefined}
                        className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 hover:bg-pasir aria-[current]:bg-hijau-muda md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_160px] md:px-5 ${i ? "border-t border-garis-muda" : ""}`}
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-emas-muda text-sm font-extrabold text-hijau">{inisial(j.nama)}</span>
                          <span className="min-w-0">
                            <span className="block truncate font-bold">{j.nama}</span>
                            <span className="block truncate text-sm text-redup">{alamatSingkat(j)}</span>
                          </span>
                        </span>
                        <span className="hidden flex-wrap gap-1.5 md:flex">
                          {j.tag.length ? j.tag.map((t) => <TagChip key={t} t={t} />) : <span className="text-sm text-redup">Tanpa tag</span>}
                        </span>
                        <span className="angka text-[15px] text-redup">{j.hp ? samarkan(j.hp) : "—"}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="border-t border-garis-muda px-5 py-3 text-sm text-redup">Menampilkan {tampil.length} dari {semua.length} jamaah</p>
              </>
            ) : (
              <div className="p-4">
                <Kosong judul="Tidak ada jamaah yang cocok" isi={q ? `Tidak ditemukan untuk "${q}".` : "Coba pilih tag lain."} />
              </div>
            )}
          </Kartu>
        </div>
      </div>
    </>
  );
}
