import { cache } from "react";
import { getDb } from "@/lib/db";
import { TITULAR_LEGAL } from "@/lib/site";

/**
 * Titular y NIF para las páginas legales, leídos de Ajustes del TPV (configuracion_tpv.datosNegocio en Neon).
 * Solo se leen esos dos campos. Si no hay datos reales (plantilla 00000000T), el NIF no se muestra.
 */
export const getDatosLegales = cache(async (): Promise<{ titular: string; nif: string }> => {
  const fallback = { titular: TITULAR_LEGAL, nif: "" };
  const sql = getDb();
  if (!sql) return fallback;
  try {
    const rows = (await sql.query(
      `SELECT COALESCE(datos->'datosNegocio'->>'nif', datos->'negocio'->>'nif') AS nif,
              COALESCE(datos->'datosNegocio'->>'titular', datos->'negocio'->>'titular') AS titular
         FROM configuracion_tpv WHERE id = 'global_config' LIMIT 1`
    )) as Array<{ nif: string | null; titular: string | null }>;
    const r = rows[0];
    if (!r) return fallback;
    const nif = (r.nif || "").trim().toUpperCase();
    const titular = (r.titular || "").trim();
    return {
      nif: nif && nif !== "00000000T" ? nif : "",
      // "Pepi" es el valor de la plantilla: para el aviso legal hace falta el nombre completo.
      titular: titular && titular.toLowerCase() !== "pepi" && titular.includes(" ") ? titular : TITULAR_LEGAL,
    };
  } catch {
    return fallback;
  }
});
