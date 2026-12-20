/**
 * Tras cambiar de página en un listado, lleva la vista al principio del listado
 * (justo debajo de la barra de menú fija) en vez de subir arriba del todo.
 * Si el principio del listado ya se ve, no mueve nada.
 */
export function subirAlListado(el: HTMLElement | null) {
  if (!el || typeof window === "undefined") return;
  const cabecera = document.querySelector("header");
  const altoCabecera = cabecera ? Math.max(0, cabecera.getBoundingClientRect().bottom) : 0;
  const margen = 12;
  const arribaListado = el.getBoundingClientRect().top;
  if (arribaListado >= altoCabecera && arribaListado < window.innerHeight / 2) return;
  window.scrollTo({
    top: Math.max(0, arribaListado + window.scrollY - altoCabecera - margen),
    behavior: "smooth",
  });
}
