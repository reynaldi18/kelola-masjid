import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { KartuKasJumat } from "@/components/kartu-kas-jumat";
import { ambilMasjid, dataKasJumat } from "@/lib/data";

// Kartu Laporan Kas Jumat sebagai PNG 1080×1080 (untuk diunduh / dibagikan).
// Hanya untuk pengurus yang login (data dibaca lewat RLS).
export async function GET(_: Request, { params }: RouteContext<"/api/kartu-kas/[tanggal]">) {
  const { tanggal } = await params;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return new Response("Tanggal tidak valid", { status: 400 });
  const [data, masjid] = await Promise.all([dataKasJumat(tanggal), ambilMasjid()]);
  if (!data.infaq) return new Response("Infaq Jumat belum dicatat", { status: 404 });

  const dir = join(process.cwd(), "node_modules/@fontsource/plus-jakarta-sans/files");
  const [biasa, tebal] = await Promise.all([
    readFile(join(dir, "plus-jakarta-sans-latin-500-normal.woff")),
    readFile(join(dir, "plus-jakarta-sans-latin-800-normal.woff")),
  ]);

  return new ImageResponse(<KartuKasJumat d={{ ...data, masjid }} />, {
    width: 1080,
    height: 1080,
    fonts: [
      { name: "Plus Jakarta Sans", data: biasa, weight: 500, style: "normal" },
      { name: "Plus Jakarta Sans", data: tebal, weight: 800, style: "normal" },
    ],
    headers: { "Content-Disposition": `inline; filename="laporan-kas-jumat-${tanggal}.png"` },
  });
}
