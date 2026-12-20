import type { Metadata } from "next";
import Link from "next/link";
import { getCatalogoSeo } from "@/lib/seo";
import { PaginaLegal, datosTitular } from "@/components/PaginaLegal";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reservas, recogida y devoluciones",
  description: "Cómo funcionan las reservas con recogida en tienda, las citas y las devoluciones en Blanco Negro (Boiro).",
  alternates: { canonical: "/condiciones" },
};

export default async function CondicionesPage() {
  const { data } = await getCatalogoSeo();
  const d = datosTitular(data.config);
  return (
    <PaginaLegal config={data.config} sections={data.sections} titulo="Reservas, recogida y devoluciones">
      <p>
        Por ahora <strong>no hacemos envíos</strong>. Desde la web puedes reservar artículos y recogerlos en la tienda
        {d.direccion ? <> ({d.direccion})</> : null}. Estas condiciones explican cómo funciona.
      </p>

      <h2>1. Cómo se reserva</h2>
      <ul>
        <li>Añade los artículos a la cesta y confirma la reserva con tu nombre, teléfono y email.</li>
        <li>Recibirás un número de reserva. Te avisaremos cuando esté preparada.</li>
        <li>Si un artículo se ha agotado mientras tanto, te lo diremos y no tendrás que pagar nada por él.</li>
      </ul>

      <h2>2. Precio y pago</h2>
      <ul>
        <li>Los precios están en euros e incluyen el IVA.</li>
        <li>Pagas al recoger en la tienda. Si la web te ofrece pagar antes por Bizum, el importe será el mismo y te lo indicaremos en la reserva.</li>
      </ul>

      <h2>3. Recogida</h2>
      <ul>
        <li>Recoge tu reserva en la tienda{d.horario ? <>, en horario {d.horario}</> : null}.</li>
        <li>Te guardamos la reserva durante <strong>7 días</strong> desde que te avisamos de que está lista. Si no puedes venir, avísanos y lo hablamos.</li>
        <li>Puedes anular la reserva antes de recogerla sin ningún coste. Si ya la habías pagado por Bizum, te devolvemos el dinero.</li>
      </ul>

      <h2>4. Cambios y devoluciones</h2>
      <ul>
        <li>Puedes cambiar o devolver un artículo en los <strong>14 días</strong> siguientes a la recogida, con el ticket y en el mismo estado en que lo llevaste.</li>
        <li>Te devolvemos el dinero por el mismo medio con el que pagaste.</li>
        <li>Si un artículo tiene un defecto, tienes la garantía legal de 3 años. Tráelo a la tienda o escríbenos y lo solucionamos.</li>
        <li>Por higiene, no se pueden devolver inciensos, velas ni aceites que estén abiertos o usados, salvo que tengan un defecto.</li>
      </ul>

      <h2>5. Citas para terapias</h2>
      <ul>
        <li>Las citas se piden por WhatsApp o por teléfono y se pagan en la tienda el día de la sesión.</li>
        <li>Si no puedes venir, avísanos con al menos <strong>24 horas</strong> para poder dar la hora a otra persona.</li>
        <li>Las terapias son técnicas de bienestar y no sustituyen la atención médica (más información en el <Link href="/aviso-legal">aviso legal</Link>).</li>
      </ul>

      <h2>6. Contacto y reclamaciones</h2>
      <p>
        Para cualquier duda o reclamación escríbenos a <a href={`mailto:${d.email}`}>{d.email}</a>
        {d.telefono ? <> o llama al {d.telefono}</> : null}. También tienes hojas de reclamaciones en la tienda.
      </p>
    </PaginaLegal>
  );
}
