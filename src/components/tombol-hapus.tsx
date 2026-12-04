"use client";

/** Tombol submit yang meminta konfirmasi sebelum menghapus. */
export function TombolHapus({ pesan, className, label, children }: { pesan: string; className?: string; label: string; children: React.ReactNode }) {
  return (
    <button aria-label={label} className={className} onClick={(e) => { if (!confirm(pesan)) e.preventDefault(); }}>
      {children}
    </button>
  );
}
