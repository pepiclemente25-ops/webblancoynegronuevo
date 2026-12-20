import Link from "next/link";
import { getCatalogoSeo } from "@/lib/seo";
import { MainPageClient } from "@/components/MainPageClient";
import { JsonLd } from "@/components/JsonLd";
import { SITE_URL, DESCRIPCION_NEGOCIO } from "@/lib/site";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function Home() {
  const { data, productos, terapias } = await getCatalogoSeo();
  const c = data.config;

  const negocio = {
    "@context": "https://schema.org",
    "@type": "HealthAndBeautyBusiness",
    "@id": `${SITE_URL}/#negocio`,
    name: c.name,
    description: DESCRIPCION_NEGOCIO,
    url: `${SITE_URL}/`,
    image: `${SITE_URL}/icon.png`,
    ...(c.phone ? { telephone: c.phone } : {}),
    ...(c.email ? { email: c.email } : {}),
    address: {
      "@type": "PostalAddress",
      streetAddress: c.address,
      addressLocality: c.city,
      addressCountry: "ES",
    },
    ...(c.schedule ? { openingHours: c.schedule } : {}),
    sameAs: [c.googleMapsUrl, c.googleReviewsUrl].filter(Boolean),
  };

  const sitio = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: c.name,
    url: `${SITE_URL}/`,
    inLanguage: "es",
  };

  return (
    <>
      <JsonLd data={negocio} />
      <JsonLd data={sitio} />
      <MainPageClient data={data} />
      {/* Enlaces rastreables a cada ficha (Google y asistentes de IA). Plegados para que no estorben al cliente. */}
      <nav aria-label="Índice de la web" className="bg-[#14392a] px-4 pb-8 text-[#9fb5a8] text-xs">
        <details className="mx-auto max-w-7xl border-t border-[#235a42] pt-4">
          <summary className="cursor-pointer select-none text-[#9fb5a8] hover:text-white">Índice de la web</summary>
          <div className="mt-4 space-y-4">
            <p>
              <Link href="/sobre-mi" className="hover:text-white hover:underline">Sobre mí</Link>
            </p>
            {terapias.length > 0 ? (
              <div>
                <h2 className="font-semibold text-[#cfd6d1]">Terapias</h2>
                <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                  {terapias.map(({ slug, item }) => (
                    <li key={slug}><Link href={`/terapia/${slug}`} className="hover:text-white hover:underline">{item.title}</Link></li>
                  ))}
                </ul>
              </div>
            ) : null}
            {productos.length > 0 ? (
              <div>
                <h2 className="font-semibold text-[#cfd6d1]">Productos</h2>
                <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                  {productos.map(({ slug, item }) => (
                    <li key={slug}><Link href={`/producto/${slug}`} className="hover:text-white hover:underline">{item.name}</Link></li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </details>
      </nav>
    </>
  );
}
