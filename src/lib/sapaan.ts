export function sapaan(nama: string): string {
  if (/^(Ibu|Hj\.?|Ustadzah)\s/i.test(nama)) {
    const n = nama.replace(/^(Ibu|Hj\.?|Ustadzah)\s+/i, "").split(" ")[0];
    return `Ibu ${n}`;
  }
  const n = nama.replace(/^((H|Ir|Dr|Ust)\.?\s+)+/i, "").split(" ")[0];
  return `Pak ${n}`;
}
