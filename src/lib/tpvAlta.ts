import crypto from "crypto";

/**
 * Alta de un PC nuevo del TPV con un código de un solo uso.
 *
 * El TPV que ya funciona deja en la tabla `tpv_altas` un paquete CERRADO con sus claves. La llave que lo abre
 * sale del código que la persona escribe en el PC nuevo, y ese código nunca llega aquí: la web recibe solo
 * una "prueba" de que el PC nuevo lo conoce. Por eso la web no puede abrir el paquete; solo lo entrega.
 *
 * Reglas: un solo uso, caduca (lo marca el TPV: 30 minutos) y se anula al quinto intento fallido.
 */

const MAX_INTENTOS = 5;

/** Lo mínimo que se necesita de la base de datos: una consulta con parámetros que devuelve filas. */
export interface SqlAlta {
  query: (texto: string, parametros?: unknown[]) => Promise<unknown>;
}

export type ResultadoAlta = { ok: true; paquete: string } | { ok: false };

export async function entregarPaqueteAlta(sql: SqlAlta, id: unknown, prueba: unknown): Promise<ResultadoAlta> {
  const idOk = typeof id === "string" && /^[0-9A-Z]{6}$/.test(id);
  const pruebaOk = typeof prueba === "string" && /^[0-9a-f]{64}$/.test(prueba);
  if (!idOk || !pruebaOk) return { ok: false };

  const huella = crypto.createHash("sha256").update(prueba as string).digest("hex");
  try {
    // Entregar y borrar en un solo paso: dos peticiones a la vez no pueden llevarse el mismo paquete.
    const filas = (await sql.query(
      `DELETE FROM tpv_altas
        WHERE id = $1 AND prueba = $2 AND expira_at > NOW() AND intentos < $3
        RETURNING paquete`,
      [id, huella, MAX_INTENTOS]
    )) as Array<{ paquete: string }>;
    if (Array.isArray(filas) && filas.length > 0 && typeof filas[0].paquete === "string") {
      return { ok: true, paquete: filas[0].paquete };
    }
    // No ha valido: se cuenta el intento y se limpia lo caducado o agotado.
    await sql.query(`UPDATE tpv_altas SET intentos = intentos + 1 WHERE id = $1`, [id]);
    await sql.query(`DELETE FROM tpv_altas WHERE expira_at <= NOW() OR intentos >= $1`, [MAX_INTENTOS]);
  } catch {
    // La tabla no existe todavía (nunca se ha creado un código) o la base de datos no responde.
  }
  return { ok: false };
}
