import { getDb } from "@/lib/db";

type Sql = NonNullable<ReturnType<typeof getDb>>;

/** Clave de configuracion_web que escribe el TPV (pestaña P.WEB) para abrir o cerrar las compras en la web. */
export const CLAVE_COMPRAS_ACTIVAS = "compras_web_activas";

/**
 * ¿Están abiertas las compras online? Las controla la dueña desde el TPV.
 * Si no hay dato o falla la base de datos, se consideran cerradas (más seguro).
 */
export async function comprasWebActivas(sql: Sql | null = getDb()): Promise<boolean> {
  if (!sql) return false;
  try {
    const rows = (await sql.query("SELECT valor FROM configuracion_web WHERE clave = $1 LIMIT 1", [
      CLAVE_COMPRAS_ACTIVAS,
    ])) as { valor: string | null }[];
    const v = String(rows[0]?.valor ?? "").trim().toLowerCase();
    return v === "1" || v === "true" || v === "si" || v === "sí";
  } catch {
    return false;
  }
}
