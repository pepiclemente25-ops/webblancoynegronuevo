import type { Metadata } from "next";
import { getCatalogoSeo } from "@/lib/seo";
import { PaginaLegal } from "@/components/PaginaLegal";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Política de cookies",
  description: "Qué cookies usa la web de Blanco Negro.",
  alternates: { canonical: "/cookies" },
};

export default async function CookiesPage() {
  const { data } = await getCatalogoSeo();
  return (
    <PaginaLegal config={data.config} sections={data.sections} titulo="Política de cookies">
      <p>
        Las cookies son pequeños archivos que algunas webs guardan en tu navegador. Esta web <strong>no usa cookies de
        publicidad ni de estadísticas</strong>, y por eso no te pedimos que las aceptes.
      </p>

      <h2>Qué guardamos en tu navegador</h2>
      <ul>
        <li>
          <strong>Tu cesta de reserva:</strong> los artículos que vas añadiendo se guardan en tu propio navegador
          (almacenamiento local) para que no se pierdan si recargas la página. No se envían a ningún sitio hasta que confirmas
          la reserva.
        </li>
        <li>
          <strong>Seguridad del alojamiento:</strong> el servicio que aloja la web puede usar cookies técnicas para protegerla
          de ataques. Son necesarias para que la web funcione.
        </li>
      </ul>
      <p>Estas cookies y datos técnicos están permitidos sin consentimiento porque son imprescindibles.</p>

      <h2>Enlaces a otros servicios</h2>
      <p>
        Si pulsas un enlace a Google Maps o a WhatsApp, saldrás de esta web y esos servicios aplicarán sus propias cookies y
        normas.
      </p>

      <h2>Cómo borrarlas</h2>
      <p>Puedes borrar las cookies y los datos guardados desde la configuración de tu navegador cuando quieras. Si lo haces, se vaciará la cesta.</p>

      <p>Si algún día añadimos cookies de estadísticas o publicidad, te pediremos permiso antes y actualizaremos esta página.</p>
    </PaginaLegal>
  );
}
