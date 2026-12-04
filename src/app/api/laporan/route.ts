import { type NextRequest } from "next/server";
import { daftarTransaksi, pengurusSaya } from "@/lib/data";

// Ekspor transaksi periode ke CSV (dibuka langsung oleh Excel / Google Sheets).
export async function GET(req: NextRequest) {
  await pengurusSaya();
  const dari = req.nextUrl.searchParams.get("dari") ?? "";
  const sampai = req.nextUrl.searchParams.get("sampai") ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dari) || !/^\d{4}-\d{2}-\d{2}$/.test(sampai)) {
    return new Response("Periode tidak valid", { status: 400 });
  }
  const data = await daftarTransaksi({ dari, sampai });
  const sel = (v: unknown) => {
    const s = String(v ?? "");
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const kepala = ["Tanggal", "Jenis", "Judul", "Kategori", "Dana", "Akun Kas", "Dari/Kepada", "Keterangan", "Status", "Masuk", "Keluar"];
  const baris = data
    .slice()
    .reverse()
    .map((t) => [
      t.tanggal, t.jenis === "masuk" ? "Uang Masuk" : "Uang Keluar", t.judul, t.kategori.nama, t.dana.nama, t.akun.nama,
      t.pihak, t.keterangan, t.status, t.jenis === "masuk" ? t.nominal : "", t.jenis === "keluar" ? t.nominal : "",
    ].map(sel).join(";"));
  // BOM + pemisah titik koma agar Excel berbahasa Indonesia membaca kolom dengan benar.
  const csv = "﻿" + [kepala.join(";"), ...baris].join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="laporan-kas-${dari}_${sampai}.csv"`,
    },
  });
}
