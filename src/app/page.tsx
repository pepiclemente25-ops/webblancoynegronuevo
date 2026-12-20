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
      {/* Enlaces rastreables a cada ficha, para que Google y los asistentes de IA las encuentren */}
      <section aria-label="Catálogo completo" className="bg-[#14392a] px-4 py-10 text-[#cfe9d6] border-t border-[#235a42]">
        <div className="mx-auto max-w-7xl">
          <p className="mb-6">
            <Link href="/sobre-mi" className="font-semibold text-[#7fd6c2] hover:underline">Conoce a la terapeuta: Sobre mí</Link>
          </p>
          {terapias.length > 0 ? (
            <>
              <h2 className="font-serif text-xl font-bold text-white">Nuestras terapias</h2>
              <ul className="mt-3 grid gap-x-8 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
                {terapias.map(({ slug, item }) => (
                  <li key={slug}><Link href={`/terapia/${slug}`} className="text-[#a8e6a1] hover:underline">{item.title}</Link></li>
                ))}
              </ul>
            </>
          ) : null}
          {productos.length > 0 ? (
            <>
              <h2 className="mt-8 font-serif text-xl font-bold text-white">Productos de la tienda</h2>
              <ul className="mt-3 grid gap-x-8 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
                {productos.map(({ slug, item }) => (
                  <li key={slug}><Link href={`/producto/${slug}`} className="text-[#a8e6a1] hover:underline">{item.name}</Link></li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
      </section>
    </>
  );
}
