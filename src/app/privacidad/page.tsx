import type { Metadata } from "next";
import { getCatalogoSeo } from "@/lib/seo";
import { getDatosLegales } from "@/lib/datosLegales";
import { PaginaLegal, datosTitular } from "@/components/PaginaLegal";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Política de privacidad",
  description: "Cómo tratamos tus datos personales en Blanco Negro (Boiro).",
  alternates: { canonical: "/privacidad" },
};

export default async function PrivacidadPage() {
  const { data } = await getCatalogoSeo();
  const d = datosTitular(data.config);
  const { titular: TITULAR_LEGAL, nif: NIF_TITULAR } = await getDatosLegales();
  return (
    <PaginaLegal config={data.config} sections={data.sections} titulo="Política de privacidad">
      <p>
        Aquí te contamos, de forma sencilla, qué datos tuyos usamos, para qué y qué derechos tienes. Cumplimos el Reglamento
        General de Protección de Datos (RGPD) y la Ley Orgánica 3/2018 (LOPDGDD).
      </p>

      <h2>Responsable</h2>
      <ul>
        <li><strong>Responsable:</strong> {TITULAR_LEGAL} ({d.nombreComercial}){NIF_TITULAR ? `, NIF ${NIF_TITULAR}` : ""}</li>
        {d.direccion ? <li><strong>Dirección:</strong> {d.direccion}</li> : null}
        <li><strong>Email:</strong> <a href={`mailto:${d.email}`}>{d.email}</a></li>
      </ul>

      <h2>Qué datos recogemos</h2>
      <ul>
        <li><strong>Al reservar artículos en la web:</strong> nombre, teléfono, email y los artículos que reservas.</li>
        <li><strong>Al pedir cita o escribirnos por WhatsApp, teléfono o email:</strong> los datos que tú nos des (nombre, teléfono y lo que nos cuentes).</li>
      </ul>
      <p>No pedimos datos de salud por la web. Si en una sesión nos cuentas algo sobre tu salud, solo se usa para adaptar la sesión y no se publica ni se cede.</p>

      <h2>Para qué los usamos</h2>
      <ul>
        <li>Preparar tu reserva, avisarte cuando esté lista y entregártela en la tienda.</li>
        <li>Gestionar tus citas y responder a tus consultas.</li>
        <li>Cumplir obligaciones legales (por ejemplo, facturas y contabilidad).</li>
      </ul>
      <p>No enviamos publicidad ni vendemos tus datos a nadie.</p>

      <h2>Por qué podemos usarlos</h2>
      <ul>
        <li>Para reservas y citas: porque tú nos lo pides (medidas previas a un contrato y el propio contrato).</li>
        <li>Para facturas y contabilidad: porque lo exige la ley.</li>
      </ul>

      <h2>Cuánto tiempo los guardamos</h2>
      <p>
        Mientras dure la reserva o la relación contigo y, después, el tiempo que exige la ley (por ejemplo, seis años para
        documentos contables). Las reservas que no se recogen se borran en un plazo razonable.
      </p>

      <h2>Quién más los ve</h2>
      <p>
        Nadie, salvo los proveedores que necesitamos para que la web funcione: el alojamiento de la web y de la base de datos
        y el servicio de correo con el que te enviamos los avisos. Solo los usan para darnos ese servicio. Si nos escribes por
        WhatsApp, se aplican también las condiciones de WhatsApp.
      </p>

      <h2>Tus derechos</h2>
      <p>
        Puedes pedir ver tus datos, corregirlos, borrarlos, limitar su uso, oponerte o llevártelos, escribiendo a{" "}
        <a href={`mailto:${d.email}`}>{d.email}</a>. Si crees que no los tratamos bien, puedes reclamar ante la Agencia
        Española de Protección de Datos (<a href="https://www.aepd.es" target="_blank" rel="noopener noreferrer">www.aepd.es</a>).
      </p>
    </PaginaLegal>
  );
}
