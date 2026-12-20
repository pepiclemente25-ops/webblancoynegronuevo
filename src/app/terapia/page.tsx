import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

// /terapia sin nombre: lleva a la carta de terapias de la portada.
export default function TerapiasPage() {
  redirect("/#carta-terapias");
}
