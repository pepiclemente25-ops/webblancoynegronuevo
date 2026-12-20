import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

// /producto sin nombre: lleva a la tienda de la portada.
export default function ProductosPage() {
  redirect("/#tienda");
}
