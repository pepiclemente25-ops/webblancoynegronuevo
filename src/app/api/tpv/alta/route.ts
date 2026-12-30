import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { entregarPaqueteAlta } from "@/lib/tpvAlta";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const SIN_CACHE = { "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0" };

/**
 * Un PC nuevo del TPV pide aquí el paquete de claves con su código de alta.
 * Recibe { id, prueba } y devuelve { ok: true, paquete } una única vez. Ver src/lib/tpvAlta.ts.
 */
export async function POST(req: NextRequest) {
  let cuerpo: { id?: unknown; prueba?: unknown } = {};
  try {
    cuerpo = await req.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400, headers: SIN_CACHE });
  }
  const sql = getDb();
  if (!sql) return NextResponse.json({ ok: false }, { status: 404, headers: SIN_CACHE });

  const resultado = await entregarPaqueteAlta(sql, cuerpo?.id, cuerpo?.prueba);
  return NextResponse.json(resultado, { status: resultado.ok ? 200 : 404, headers: SIN_CACHE });
}
