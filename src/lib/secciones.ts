import type { WebSectionItem } from "@/types/content";

/**
 * Secciones de la portada que se pueden ocultar desde Diseño web del TPV, con el ancla (#) que las abre.
 * Si una sección está oculta, se quita también todo lo que lleva a ella (menú, pie, botones, enlaces).
 */
const SECCIONES: Record<string, { id: string; tipo: string }> = {
  "#inicio": { id: "sec-hero", tipo: "hero" },
  "#tienda": { id: "sec-tienda", tipo: "tienda" },
  "#bienestar": { id: "sec-bienestar", tipo: "bienestar" },
  "#carta-terapias": { id: "sec-terapias", tipo: "terapias" },
  "#sobre-mi": { id: "sec-sobre-mi", tipo: "sobre_mi" },
  "#faq": { id: "sec-faq", tipo: "faq" },
};

function buscar(sections: WebSectionItem[] | undefined, id: string, tipo: string) {
  return sections?.find((s) => s.idSeccion === id || s.id === id || s.tipoPlantilla === tipo);
}

/** true si la sección (por id, p. ej. "sec-tienda") está oculta en el TPV. */
export function seccionOculta(sections: WebSectionItem[] | undefined, id: string): boolean {
  const def = Object.values(SECCIONES).find((d) => d.id === id);
  return buscar(sections, id, def?.tipo || "")?.activo === false;
}

/** true si un enlace ("/#tienda", "#carta-terapias"...) lleva a una sección oculta. */
export function enlaceOculto(sections: WebSectionItem[] | undefined, href: string | undefined): boolean {
  if (!href) return false;
  const i = href.indexOf("#");
  if (i < 0) return false;
  const ancla = href.slice(i);
  if (ancla === "#inicio") return false; // "Inicio" siempre lleva arriba de la portada
  const def = SECCIONES[ancla];
  return def ? buscar(sections, def.id, def.tipo)?.activo === false : false;
}
