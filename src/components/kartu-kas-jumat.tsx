// Kartu Laporan Kas Jumat (1080×1080). Ditulis dengan inline style + flex saja
// supaya bisa dipakai di halaman dan di ImageResponse (next/og).
import { hijriah, rp, rpSingkat, rpTanda, tgl, tglPanjang, tglPendek } from "@/lib/format";

export type DataKartu = {
  masjid: { nama: string; alamat: string | null; kota: string | null };
  tanggal: string;
  infaq: { kotak_amal: number; qris: number } | null;
  dariPekan: string;
  saldoJumatLalu: number;
  masukPekan: number;
  keluarPekan: number;
  saldoKini: number;
  dana: { nama: string; saldo: number }[];
};

const C = {
  hijau: "#0F4C3A", gelap: "#0A3628", pasir: "#F6F1E6", kartu: "#FFFDF8", garis: "#E5DBC6", emas: "#B8862B",
  emasMuda: "#F6EBD3", masuk: "#1E7A4C", keluar: "#A8381E", tinta: "#1D2823", redup: "#58635D", pucat: "#D6E5DC",
};

export function KartuKasJumat({ d, s = 1 }: { d: DataKartu; s?: number }) {
  const px = (n: number) => n * s;
  const total = d.infaq ? d.infaq.kotak_amal + d.infaq.qris : 0;
  const baris = (label: string, nilai: string, warna = C.tinta, tebal = 700) => (
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: px(30), padding: `${px(10)}px 0` }}>
      <span style={{ color: C.redup }}>{label}</span>
      <span style={{ color: warna, fontWeight: tebal }}>{nilai}</span>
    </div>
  );
  const kota = d.masjid.kota?.replace("Kota ", "") ?? "";
  return (
    <div
      style={{
        width: px(1080), height: px(1080), display: "flex", flexDirection: "column", background: C.pasir,
        fontFamily: "'Plus Jakarta Sans', sans-serif", color: C.tinta,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: px(24), background: C.hijau, color: "#fff", padding: `${px(48)}px ${px(64)}px` }}>
        <div style={{ width: px(88), height: px(88), borderRadius: px(16), background: C.emas, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width={px(54)} height={px(54)} viewBox="0 0 24 24" fill="none" stroke={C.hijau} strokeWidth="1.8">
            <rect x="6" y="6" width="12" height="12" />
            <rect x="6" y="6" width="12" height="12" transform="rotate(45 12 12)" />
            <circle cx="12" cy="12" r="2.2" />
          </svg>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: px(40), fontWeight: 800 }}>{d.masjid.nama}</div>
          <div style={{ fontSize: px(26), color: C.pucat }}>{[d.masjid.alamat, kota].filter(Boolean).join(", ")}</div>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", padding: `${px(44)}px ${px(64)}px`, gap: px(28), flex: 1 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: px(24), fontWeight: 800, letterSpacing: px(2), color: C.redup }}>LAPORAN KAS JUMAT</div>
            <div style={{ fontSize: px(40), fontWeight: 800 }}>{tglPanjang(d.tanggal)}</div>
          </div>
          <div style={{ fontSize: px(26), color: C.redup }}>{hijriah(d.tanggal)}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", background: C.hijau, color: "#fff", borderRadius: px(28), padding: `${px(32)}px ${px(40)}px` }}>
          <div style={{ fontSize: px(28), color: C.pucat }}>Infaq Jumat hari ini</div>
          <div style={{ fontSize: px(80), fontWeight: 800, letterSpacing: px(-1) }}>{rpTanda(total, "masuk")}</div>
          {d.infaq && (
            <div style={{ display: "flex", gap: px(32), fontSize: px(26), color: C.pucat }}>
              <span>{`Kotak amal ${rp(d.infaq.kotak_amal)}`}</span>
              <span>{`QRIS ${rp(d.infaq.qris)}`}</span>
            </div>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", background: C.kartu, border: `${px(2)}px solid ${C.garis}`, borderRadius: px(28), padding: `${px(24)}px ${px(40)}px` }}>
          <div style={{ fontSize: px(26), fontWeight: 800, color: C.redup, padding: `${px(6)}px 0` }}>
            {`Kas pekan ini (${tglPendek(d.dariPekan)} – ${tgl(d.tanggal).replace(/ \d{4}$/, "")})`}
          </div>
          {baris("Saldo Jumat lalu", rp(d.saldoJumatLalu))}
          {baris("+ Uang Masuk", rpTanda(d.masukPekan, "masuk"), C.masuk)}
          {baris("− Uang Keluar", rpTanda(d.keluarPekan, "keluar"), C.keluar)}
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: px(36), fontWeight: 800, borderTop: `${px(2)}px solid ${C.garis}`, paddingTop: px(16), marginTop: px(6) }}>
            <span>Saldo saat ini</span>
            <span style={{ color: C.hijau }}>{rp(d.saldoKini)}</span>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: px(12), fontSize: px(24), color: C.redup, marginTop: px(12) }}>
            {d.dana.map((x) => (
              <span key={x.nama}>{`${x.nama} ${rpSingkat(x.saldo)}`}</span>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "auto", fontSize: px(26) }}>
          <span style={{ fontWeight: 800, color: C.hijau }}>Jazakumullahu khairan atas infaq Anda</span>
          <span style={{ color: C.redup }}>Laporan lengkap: halaman masjid</span>
        </div>
      </div>
    </div>
  );
}

export function teksWhatsApp(d: DataKartu, urlPublik: string) {
  const total = d.infaq ? d.infaq.kotak_amal + d.infaq.qris : 0;
  return [
    "Assalamu'alaikum warahmatullah.",
    `Laporan Kas Jumat ${d.masjid.nama}, ${tglPanjang(d.tanggal)}:`,
    `• Infaq Jumat: ${rp(total)}`,
    `• Saldo saat ini: ${rp(d.saldoKini)}`,
    `Laporan lengkap: ${urlPublik}`,
    "Jazakumullahu khairan.",
  ].join("\n");
}
