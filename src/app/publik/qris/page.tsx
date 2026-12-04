import Link from "next/link";
import { Ikon } from "@/components/ikon";
import { Kartu, tombol } from "@/components/ui";
import { ambilMasjid } from "@/lib/data";

export const metadata = { title: "Infaq via QRIS" };

/** Pola QR contoh (bukan kode yang bisa dibayar) selama gambar QRIS resmi belum diunggah. */
const N = 25;
const SEL: [number, number][] = (() => {
  const sel: [number, number][] = [];
  let acak = 20261204;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      acak = (acak * 1103515245 + 12345) % 2147483648;
      if ((x < 8 && y < 8) || (x > N - 9 && y < 8) || (x < 8 && y > N - 9)) continue;
      if (acak / 2147483648 < 0.48) sel.push([x, y]);
    }
  return sel;
})();

function QrContoh() {
  const n = N;
  const sel = SEL;
  const kotak = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width={7} height={7} fill="#1D2823" />
      <rect x={x + 1} y={y + 1} width={5} height={5} fill="#fff" />
      <rect x={x + 2} y={y + 2} width={3} height={3} fill="#1D2823" />
    </g>
  );
  return (
    <svg viewBox={`-1 -1 ${n + 2} ${n + 2}`} className="size-full" role="img" aria-label="Contoh kode QRIS">
      <rect x={-1} y={-1} width={n + 2} height={n + 2} fill="#fff" />
      {sel.map(([x, y]) => <rect key={`${x},${y}`} x={x} y={y} width={1} height={1} fill="#1D2823" />)}
      {kotak(0, 0)}{kotak(n - 7, 0)}{kotak(0, n - 7)}
    </svg>
  );
}

export default async function QrisPage() {
  const m = await ambilMasjid();
  const kota = m.kota?.replace(/^Kota /, "") ?? "";
  return (
    <div className="mx-auto flex max-w-md flex-col gap-4">
      <Link href="/publik" className="flex min-h-11 items-center gap-1 font-bold text-hijau">
        <Ikon nama="kiri" ukuran={20} tebal={2.2} /> Kembali
      </Link>
      <Kartu className="text-center">
        <h1 className="text-[22px] font-extrabold">Infaq via QRIS</h1>
        <p className="text-redup">{m.nama}{kota && ` · ${kota}`}</p>
        <div className="mx-auto mt-4 w-full max-w-[280px] rounded-3xl border-2 border-garis bg-white p-4">
          <div className="mb-2 text-left text-xl font-extrabold tracking-tight">QRIS</div>
          <div className="aspect-square">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {m.qris_gambar_url ? <img src={m.qris_gambar_url} alt={`Kode QRIS ${m.nama}`} className="size-full object-contain" /> : <QrContoh />}
          </div>
          {m.qris_nama && <div className="mt-2 font-bold">a.n. {m.qris_nama}</div>}
          <div className="text-sm text-redup">{m.qris_nmid}{!m.qris_gambar_url && " · kode contoh"}</div>
        </div>
      </Kartu>
      <Kartu>
        <ol className="flex flex-col gap-3">
          {[
            "Buka aplikasi bank atau dompet digital Anda.",
            <>Pilih <b>Scan/Bayar QRIS</b>, arahkan ke kode di atas.</>,
            "Isi nominal infaq, lalu konfirmasi.",
          ].map((s, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-hijau font-extrabold text-white">{i + 1}</span>
              <span className="pt-1 text-[16px]">{s}</span>
            </li>
          ))}
        </ol>
      </Kartu>
      {m.qris_gambar_url ? (
        <a href={m.qris_gambar_url} download className={tombol.garis}>
          <Ikon nama="unduh" ukuran={20} /> Simpan gambar QR
        </a>
      ) : (
        <p className="rounded-2xl bg-emas-muda p-3.5 text-sm font-semibold text-emas-teks">
          Kode di atas hanya contoh tampilan. Pengurus perlu mengisi gambar QRIS resmi masjid sebelum halaman ini dibagikan.
        </p>
      )}
      <p className="text-center text-sm text-redup">Infaq lewat QRIS tercatat di laporan kas masjid.</p>
    </div>
  );
}
