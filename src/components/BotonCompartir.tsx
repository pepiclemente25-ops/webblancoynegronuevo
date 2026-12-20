"use client";

import React, { useState } from "react";
import { Share2, Check } from "lucide-react";

async function copiar(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    // Navegadores sin portapapeles moderno
    try {
      const ta = document.createElement("textarea");
      ta.value = texto;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

/**
 * Comparte el enlace de una ficha: en el móvil abre el menú de compartir del teléfono (WhatsApp, etc.);
 * en el ordenador copia el enlace y avisa con "¡Enlace copiado!".
 */
export const BotonCompartir: React.FC<{
  url: string;
  titulo: string;
  variante?: "icono" | "boton";
  className?: string;
}> = ({ url, titulo, variante = "boton", className = "" }) => {
  const [copiado, setCopiado] = useState(false);

  const compartir = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const esMovil = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
    if (esMovil && typeof navigator.share === "function") {
      try {
        await navigator.share({ title: titulo, text: titulo, url });
        return;
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return; // el cliente cerró el menú
      }
    }
    if (await copiar(url)) {
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    }
  };

  if (variante === "icono") {
    return (
      <button
        type="button"
        onClick={compartir}
        aria-label={copiado ? "Enlace copiado" : `Compartir ${titulo}`}
        title={copiado ? "¡Enlace copiado!" : "Compartir"}
        className={`inline-flex items-center justify-center gap-1 h-8 min-w-8 px-2 rounded-full bg-white/95 text-[#237a2d] shadow-xs hover:bg-white transition cursor-pointer ${className}`}
      >
        {copiado ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
        {copiado && <span className="text-[10px] font-semibold">¡Copiado!</span>}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={compartir}
      className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl border border-[#cdeccb] bg-white hover:bg-[#eefaec] text-[#237a2d] text-xs font-semibold transition cursor-pointer ${className}`}
    >
      {copiado ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
      <span>{copiado ? "¡Enlace copiado!" : "Compartir"}</span>
    </button>
  );
};
