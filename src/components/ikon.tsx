// Ikon garis (stroke) dari sistem desain Kelola Masjid.
const PATHS: Record<string, React.ReactNode> = {
  beranda: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  keuangan: (<><path d="M3 7a2 2 0 0 1 2-2h13v4" /><path d="M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z" /><circle cx="16" cy="14.5" r="1.2" /></>),
  kalender: (<><rect x="3" y="4.5" width="18" height="16.5" rx="2" /><path d="M3 9.5h18M8 2.5v4M16 2.5v4" /></>),
  jamaah: (<><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c2 .6 3.2 2.4 3.5 5.2" /></>),
  laporan: (<><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><path d="M14 3v6h6M8 13h8M8 17h5" /></>),
  masuk: <path d="M17 7 7 17M7 9v8h8" />,
  keluar: <path d="M7 17 17 7M9 7h8v8" />,
  plus: <path d="M12 5v14M5 12h14" />,
  cek: <path d="M5 12.5 10 17 19 7" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  jam: (<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></>),
  gembok: (<><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>),
  unduh: <path d="M12 4v11M7 10l5 5 5-5M4 20h16" />,
  bagikan: (<><circle cx="18" cy="5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="19" r="2.5" /><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4" /></>),
  cari: (<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>),
  kanan: <path d="m9 6 6 6-6 6" />,
  kiri: <path d="m15 6-6 6 6 6" />,
  foto: (<><rect x="3" y="5" width="18" height="15" rx="2" /><circle cx="12" cy="12.5" r="3.5" /><path d="M8 5l1.5-2h5L16 5" /></>),
  peringatan: (<><path d="M12 3.5 2.5 20h19z" /><path d="M12 10v4.5M12 17.3v.01" /></>),
  keluarAkun: (<><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="M10 17l-5-5 5-5M5 12h11" /></>),
  wa: (<><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z" /><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 1c-1-.5-1.5-1-2-2l1-1-1-2z" /></>),
  lokasi: (<><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>),
  // ikon kategori
  kotak: (<><rect x="4" y="7" width="16" height="14" rx="1.5" /><path d="M8.5 3.5h7M12 3.5V7M9 11.5h6" /></>),
  qris: (<><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3M21 14v.01M14 21h7v-4" /></>),
  bangunan: (<><path d="M4 21V10l8-6 8 6v11" /><path d="M9 21v-6h6v6M2 21h20" /></>),
  kegiatan: (<><rect x="3" y="4.5" width="18" height="16.5" rx="2" /><path d="M3 9.5h18M8 2.5v4M16 2.5v4M8 14h3" /></>),
  zakat: (<><path d="M3 15h3l4 3h5.5a2 2 0 0 0 0-4H12" /><path d="M6 15l3-2h3" /><circle cx="16" cy="7" r="3" /></>),
  hati: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
  aula: (<><path d="M3 21h18M5 21V8l7-5 7 5v13" /><path d="M9 21v-5h6v5" /></>),
  lainnya: (<><circle cx="6" cy="12" r="1.2" /><circle cx="12" cy="12" r="1.2" /><circle cx="18" cy="12" r="1.2" /></>),
  listrik: <path d="M13 2 4 14h7l-1 8 9-12h-7z" />,
  orang: (<><circle cx="12" cy="8" r="4" /><path d="M4 21c.8-4 4-6 8-6s7.2 2 8 6" /></>),
  perlengkapan: (<><rect x="3" y="5" width="18" height="14" rx="1.5" /><rect x="7" y="9" width="10" height="6" rx="1" /></>),
  kebersihan: (<><path d="M14 3 9 13" /><path d="M6 13h8l1 8H5z" /></>),
  renovasi: (<><path d="M14.5 6.5a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3z" /><path d="M14.5 6.5 17 4l3 3-2.5 2.5" /></>),
  logo: (<><rect x="6" y="6" width="12" height="12" /><rect x="6" y="6" width="12" height="12" transform="rotate(45 12 12)" /><circle cx="12" cy="12" r="2.2" /></>),
};

export type NamaIkon = keyof typeof PATHS | string;

export function Ikon({
  nama, ukuran = 22, tebal = 1.8, className, warna = "currentColor",
}: { nama: NamaIkon; ukuran?: number; tebal?: number; className?: string; warna?: string }) {
  return (
    <svg
      aria-hidden="true" width={ukuran} height={ukuran} viewBox="0 0 24 24" fill="none" stroke={warna}
      strokeWidth={tebal} strokeLinecap="round" strokeLinejoin="round" className={className} style={{ flexShrink: 0 }}
    >
      {PATHS[nama] ?? PATHS.lainnya}
    </svg>
  );
}

/** Pola geometris tipis untuk header hijau. */
export function PolaGeometris({ id = "pola" }: { id?: string }) {
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
      <defs>
        <pattern id={id} width="44" height="44" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="#FFFFFF" strokeWidth="1" opacity="0.10">
            <rect x="13.2" y="13.2" width="17.6" height="17.6" />
            <rect x="13.2" y="13.2" width="17.6" height="17.6" transform="rotate(45 22 22)" />
            <path d="M0 22H9.5M34.5 22H44M22 0V9.5M22 34.5V44" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
