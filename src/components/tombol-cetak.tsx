"use client";

import { Ikon } from "./ikon";
import { tombol } from "./ui";

export function TombolCetak({ label = "Unduh PDF" }: { label?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={tombol.garis}>
      <Ikon nama="unduh" ukuran={20} />
      {label}
    </button>
  );
}
