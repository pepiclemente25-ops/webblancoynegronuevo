"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";

/**
 * Visor de fotos a pantalla completa con zoom.
 * - PC: rueda del ratón o clic para ampliar, arrastrar para moverse por la foto.
 * - Móvil: pellizcar o tocar dos veces para ampliar, deslizar para cambiar de foto.
 * - Teclado: Esc cierra, flechas cambian de foto, + y - amplían o reducen.
 */

const ESCALA_MAX = 5;
const ESCALA_TOQUE = 2.5;

type Punto = { x: number; y: number };

interface FotoAmpliadaProps {
  imagenes: string[];
  indiceInicial: number;
  alt: string;
  onClose: (indice: number) => void;
}

export function FotoAmpliada({ imagenes, indiceInicial, alt, onClose }: FotoAmpliadaProps) {
  const [indice, setIndice] = useState(indiceInicial);
  const [escala, setEscala] = useState(1);
  const [desp, setDesp] = useState<Punto>({ x: 0, y: 0 });
  const [gesto, setGesto] = useState(false);

  const escenarioRef = useRef<HTMLDivElement>(null);
  const punteros = useRef(new Map<number, Punto>());
  const inicioPinza = useRef<{ dist: number; escala: number; desp: Punto; medio: Punto } | null>(null);
  const inicioArrastre = useRef<{ p: Punto; desp: Punto; movido: boolean } | null>(null);
  const ultimoToque = useRef<{ t: number; p: Punto } | null>(null);
  // Copia de los valores actuales para usarlos dentro de los gestos sin esperar al render
  const estado = useRef({ escala: 1, desp: { x: 0, y: 0 } });

  const total = imagenes.length;

  const limitar = useCallback((d: Punto, s: number): Punto => {
    const el = escenarioRef.current;
    if (!el || s <= 1) return { x: 0, y: 0 };
    const maxX = ((s - 1) * el.clientWidth) / 2;
    const maxY = ((s - 1) * el.clientHeight) / 2;
    return {
      x: Math.max(-maxX, Math.min(maxX, d.x)),
      y: Math.max(-maxY, Math.min(maxY, d.y)),
    };
  }, []);

  /** Cambia zoom y posición (y guarda la copia para los gestos en curso) */
  const aplicar = useCallback((s: number, d: Punto) => {
    estado.current = { escala: s, desp: d };
    setEscala(s);
    setDesp(d);
  }, []);

  /** Punto relativo al centro del escenario */
  const relCentro = useCallback((clienteX: number, clienteY: number): Punto => {
    const r = escenarioRef.current?.getBoundingClientRect();
    if (!r) return { x: 0, y: 0 };
    return { x: clienteX - r.left - r.width / 2, y: clienteY - r.top - r.height / 2 };
  }, []);

  /** Cambia el zoom manteniendo quieto el punto p (relativo al centro) */
  const zoomEn = useCallback(
    (nuevaEscala: number, p: Punto, base = estado.current) => {
      const s2 = Math.max(1, Math.min(ESCALA_MAX, nuevaEscala));
      const f = s2 / base.escala;
      const d = { x: p.x - (p.x - base.desp.x) * f, y: p.y - (p.y - base.desp.y) * f };
      aplicar(s2, limitar(d, s2));
    },
    [limitar, aplicar]
  );

  const reiniciarZoom = useCallback(() => aplicar(1, { x: 0, y: 0 }), [aplicar]);

  const irA = useCallback(
    (paso: number) => {
      if (total <= 1) return;
      setIndice((i) => (i + paso + total) % total);
      reiniciarZoom();
    },
    [total, reiniciarZoom]
  );

  const cerrar = useCallback(() => onClose(indice), [onClose, indice]);

  // Teclado (se captura antes que el modal de producto para que Esc no cierre los dos)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      let usado = true;
      if (e.key === "Escape") cerrar();
      else if (e.key === "ArrowLeft") irA(-1);
      else if (e.key === "ArrowRight") irA(1);
      else if (e.key === "+" || e.key === "=") zoomEn(estado.current.escala * 1.5, { x: 0, y: 0 });
      else if (e.key === "-") zoomEn(estado.current.escala / 1.5, { x: 0, y: 0 });
      else usado = false;
      if (usado) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [cerrar, irA, zoomEn]);

  // Rueda del ratón (listener no pasivo para poder evitar el scroll de la página)
  useEffect(() => {
    const el = escenarioRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = Math.exp(-e.deltaY * 0.0025);
      zoomEn(estado.current.escala * factor, relCentro(e.clientX, e.clientY));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomEn, relCentro]);

  const onPointerDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    punteros.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setGesto(true);
    if (punteros.current.size === 2) {
      const [a, b] = [...punteros.current.values()];
      inicioPinza.current = {
        dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        escala: estado.current.escala,
        desp: estado.current.desp,
        medio: relCentro((a.x + b.x) / 2, (a.y + b.y) / 2),
      };
      inicioArrastre.current = null;
    } else if (punteros.current.size === 1) {
      inicioArrastre.current = {
        p: { x: e.clientX, y: e.clientY },
        desp: estado.current.desp,
        movido: false,
      };
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!punteros.current.has(e.pointerId)) return;
    punteros.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (punteros.current.size >= 2 && inicioPinza.current) {
      const [a, b] = [...punteros.current.values()];
      const ini = inicioPinza.current;
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const medio = relCentro((a.x + b.x) / 2, (a.y + b.y) / 2);
      const s2 = Math.max(1, Math.min(ESCALA_MAX, (ini.escala * dist) / ini.dist));
      const f = s2 / ini.escala;
      // El punto que estaba bajo los dedos sigue bajo los dedos
      const d = {
        x: medio.x - (ini.medio.x - ini.desp.x) * f,
        y: medio.y - (ini.medio.y - ini.desp.y) * f,
      };
      aplicar(s2, limitar(d, s2));
      return;
    }

    const arr = inicioArrastre.current;
    if (!arr) return;
    const dx = e.clientX - arr.p.x;
    const dy = e.clientY - arr.p.y;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) arr.movido = true;
    if (estado.current.escala > 1) {
      const s1 = estado.current.escala;
      aplicar(s1, limitar({ x: arr.desp.x + dx, y: arr.desp.y + dy }, s1));
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const arr = inicioArrastre.current;
    const eraUnSoloDedo = punteros.current.size === 1;
    punteros.current.delete(e.pointerId);

    if (punteros.current.size < 2) inicioPinza.current = null;
    if (punteros.current.size === 1) {
      // Queda un dedo tras pellizcar: sigue arrastrando desde ahí
      const [p] = [...punteros.current.values()];
      inicioArrastre.current = { p, desp: estado.current.desp, movido: true };
      return;
    }
    if (punteros.current.size > 0) return;
    setGesto(false);
    inicioArrastre.current = null;
    if (e.type === "pointercancel" || !eraUnSoloDedo || !arr) return;

    const dx = e.clientX - arr.p.x;
    const dy = e.clientY - arr.p.y;

    // Deslizar para cambiar de foto (solo sin zoom)
    if (arr.movido) {
      if (estado.current.escala === 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
        irA(dx < 0 ? 1 : -1);
      }
      return;
    }

    const p = relCentro(e.clientX, e.clientY);
    if (e.pointerType === "mouse") {
      // Clic: ampliar en ese punto, o volver al tamaño normal
      if (estado.current.escala > 1) reiniciarZoom();
      else zoomEn(ESCALA_TOQUE, p);
      return;
    }
    // Toque: doble toque amplía o reduce
    const ahora = Date.now();
    const ult = ultimoToque.current;
    if (ult && ahora - ult.t < 300 && Math.hypot(ult.p.x - p.x, ult.p.y - p.y) < 40) {
      ultimoToque.current = null;
      if (estado.current.escala > 1) reiniciarZoom();
      else zoomEn(ESCALA_TOQUE, p);
    } else {
      ultimoToque.current = { t: ahora, p };
    }
  };

  if (total === 0 || typeof document === "undefined") return null;

  const ampliada = escala > 1;

  return createPortal(
    <div
      className="fixed inset-0 z-[70] bg-black/95 flex flex-col select-none animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-label={`Foto ampliada: ${alt}`}
    >
      {/* Barra superior */}
      <div className="relative z-10 flex items-center justify-between gap-2 px-3 sm:px-5 py-3 text-white">
        <span className="text-xs sm:text-sm font-mono bg-white/10 rounded-full px-3 py-1">
          {total > 1 ? `${indice + 1} / ${total}` : "\u00A0"}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => zoomEn(escala / 1.5, { x: 0, y: 0 })}
            disabled={!ampliada}
            className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 disabled:opacity-40 flex items-center justify-center cursor-pointer"
            title="Reducir (-)"
            aria-label="Reducir"
          >
            <ZoomOut className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => zoomEn(escala * 1.5, { x: 0, y: 0 })}
            disabled={escala >= ESCALA_MAX}
            className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 disabled:opacity-40 flex items-center justify-center cursor-pointer"
            title="Ampliar (+)"
            aria-label="Ampliar"
          >
            <ZoomIn className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={cerrar}
            className="w-10 h-10 rounded-full bg-white text-gray-900 hover:bg-gray-100 flex items-center justify-center cursor-pointer shadow-lg"
            title="Cerrar (Esc)"
            aria-label="Cerrar foto ampliada"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Foto */}
      <div
        ref={escenarioRef}
        className={`relative flex-1 overflow-hidden touch-none ${
          ampliada ? (gesto ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in"
        }`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- foto original a tamaño completo para poder ampliarla */}
        <img
          key={indice}
          src={imagenes[indice]}
          alt={alt}
          draggable={false}
          className="absolute inset-0 w-full h-full object-contain will-change-transform"
          style={{
            transform: `translate(${desp.x}px, ${desp.y}px) scale(${escala})`,
            transition: gesto ? "none" : "transform 0.2s ease-out",
          }}
        />

        {total > 1 && !ampliada && (
          <>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              onClick={() => irA(-1)}
              className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/80 hover:bg-white text-gray-900 shadow-lg flex items-center justify-center cursor-pointer"
              title="Foto anterior"
              aria-label="Foto anterior"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              onClick={() => irA(1)}
              className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/80 hover:bg-white text-gray-900 shadow-lg flex items-center justify-center cursor-pointer"
              title="Foto siguiente"
              aria-label="Foto siguiente"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </>
        )}
      </div>

      {/* Ayuda */}
      <p className="relative z-10 text-center text-[11px] sm:text-xs text-white/70 px-4 py-3">
        <span className="sm:hidden">Pellizca o toca dos veces para ampliar. Desliza para cambiar de foto.</span>
        <span className="hidden sm:inline">
          Usa la rueda del ratón o haz clic para ampliar. Arrastra para moverte por la foto.
        </span>
      </p>
    </div>,
    document.body
  );
}
