import { Sidebar, BottomNav, TombolCatat } from "@/components/navigasi";
import { ambilMasjid, pengurusSaya } from "@/lib/data";
import { inisial } from "@/lib/format";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const [saya, masjid] = await Promise.all([pengurusSaya(), ambilMasjid()]);
  return (
    <div className="flex min-h-dvh">
      <Sidebar masjid={masjid.nama} nama={saya.nama} jabatan={saya.jabatan ?? saya.peran} inisial={inisial(saya.nama)} />
      <main className="min-w-0 flex-1 pb-28 lg:pb-10">{children}</main>
      <TombolCatat />
      <BottomNav />
    </div>
  );
}
