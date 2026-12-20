import { NextResponse } from "next/server";
import { comprasWebActivas } from "@/lib/compras";

export const dynamic = "force-dynamic";

/** La web pregunta aquí si puede vender (interruptor de P.WEB en el TPV). */
export async function GET() {
  const activas = await comprasWebActivas();
  return NextResponse.json({ activas }, { headers: { "Cache-Control": "no-store" } });
}
