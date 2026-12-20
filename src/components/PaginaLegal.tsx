import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { FECHA_TEXTOS_LEGALES } from "@/lib/site";
import type { SiteConfig, WebSectionItem } from "@/types/content";

/** Marco común de las páginas legales (aviso legal, privacidad, cookies, condiciones). */
export function PaginaLegal({ config, sections, titulo, children }: { config: SiteConfig; sections?: WebSectionItem[]; titulo: string; children: React.ReactNode }) {
  return (
    <>
      <Navbar config={config} sections={sections} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-16 pt-28 sm:px-6">
        <nav aria-label="Migas de pan" className="mb-6 text-sm text-[#2f9a3b]">
          <Link href="/" className="hover:underline">Inicio</Link> · <span className="text-[#212924]">{titulo}</span>
        </nav>
        <h1 className="font-serif text-3xl font-bold text-[#212924] sm:text-4xl">{titulo}</h1>
        <p className="mt-2 text-sm text-[#5e7065]">Última actualización: {FECHA_TEXTOS_LEGALES}</p>
        <div className="mt-8 space-y-4 text-[#3b4740] leading-relaxed [&_h2]:mt-8 [&_h2]:font-serif [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-[#212924] [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_a]:text-[#2f9a3b] [&_a]:underline">
          {children}
        </div>
      </main>
      <Footer config={config} sections={sections} />
    </>
  );
}

/** Datos del titular a partir de Ajustes del TPV. */
export function datosTitular(c: SiteConfig) {
  const direccion = [c.address, c.city].filter(Boolean).join(", ");
  return {
    nombreComercial: c.name || "Blanco Negro",
    direccion,
    email: c.email || "info@blanconegro.es",
    telefono: c.phoneDisplay || c.phone || "",
    horario: c.schedule || "",
  };
}
