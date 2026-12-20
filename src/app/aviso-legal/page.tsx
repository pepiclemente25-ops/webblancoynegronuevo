import type { Metadata } from "next";
import Link from "next/link";
import { getCatalogoSeo } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import { getDatosLegales } from "@/lib/datosLegales";
import { PaginaLegal, datosTitular } from "@/components/PaginaLegal";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Aviso legal",
  description: "Datos del titular de la web blanconegro.es y condiciones de uso.",
  alternates: { canonical: "/aviso-legal" },
};

export default async function AvisoLegalPage() {
  const { data } = await getCatalogoSeo();
  const d = datosTitular(data.config);
  const { titular: TITULAR_LEGAL, nif: NIF_TITULAR } = await getDatosLegales();
  return (
    <PaginaLegal config={data.config} sections={data.sections} titulo="Aviso legal">
      <h2>Quién está detrás de esta web</h2>
      <p>En cumplimiento de la Ley 34/2002, de servicios de la sociedad de la información y de comercio electrónico (LSSI), estos son los datos del titular:</p>
      <ul>
        <li><strong>Titular:</strong> {TITULAR_LEGAL}</li>
        {NIF_TITULAR ? <li><strong>NIF:</strong> {NIF_TITULAR}</li> : null}
        <li><strong>Nombre comercial:</strong> {d.nombreComercial}</li>
        {d.direccion ? <li><strong>Dirección:</strong> {d.direccion}</li> : null}
        <li><strong>Email:</strong> <a href={`mailto:${d.email}`}>{d.email}</a></li>
        {d.telefono ? <li><strong>Teléfono:</strong> {d.telefono}</li> : null}
        <li><strong>Web:</strong> {SITE_URL.replace(/^https?:\/\//, "")}</li>
      </ul>

      <h2>Para qué sirve esta web</h2>
      <p>
        La web da a conocer el espacio {d.nombreComercial}, sus terapias (quiromasaje y Reiki) y los artículos de la tienda.
        Desde ella se puede pedir cita y reservar artículos para recogerlos en la tienda. Las condiciones de las reservas
        están en <Link href="/condiciones">Reservas, recogida y devoluciones</Link>.
      </p>

      <h2>Terapias</h2>
      <p>
        Las terapias que se ofrecen son técnicas de bienestar, relajación y desarrollo personal. No son un acto médico ni
        sustituyen el diagnóstico o el tratamiento de un profesional sanitario. Si tienes una enfermedad o estás en
        tratamiento, consulta a tu médico.
      </p>

      <h2>Uso de la web</h2>
      <p>
        Quien visita la web se compromete a usarla de forma lícita y a no dañarla ni impedir su funcionamiento. Los textos,
        fotos, logotipos y diseño son de {TITULAR_LEGAL} o se usan con permiso, y no se pueden copiar sin autorización.
      </p>
      <p>
        Intentamos que los precios, fotos y descripciones sean correctos. Si hubiera un error evidente, te avisaremos antes de
        cerrar la reserva. Los enlaces a otras webs (por ejemplo, Google Maps o WhatsApp) llevan a servicios de terceros de
        los que no somos responsables.
      </p>

      <h2>Tus datos y cookies</h2>
      <p>
        Cómo tratamos tus datos está explicado en la <Link href="/privacidad">Política de privacidad</Link>, y el uso de cookies
        en la <Link href="/cookies">Política de cookies</Link>.
      </p>

      <h2>Ley aplicable</h2>
      <p>Esta web se rige por la ley española. Para cualquier conflicto, serán competentes los juzgados que correspondan según la ley, y, si eres consumidor, los de tu domicilio.</p>
    </PaginaLegal>
  );
}
