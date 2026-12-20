"use client";

import React from "react";
import { SiteConfig, WebSectionItem } from "@/types/content";
import { Heart } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { DESCRIPCION_NEGOCIO } from "@/lib/site";
import { BrushWaves } from "./BrushWaves";
import { enlaceOculto } from "@/lib/secciones";

interface FooterProps {
  config: SiteConfig;
  section?: WebSectionItem;
  /** Secciones de Diseño web del TPV: lo oculto allí se quita también del pie. */
  sections?: WebSectionItem[];
}

export const Footer: React.FC<FooterProps> = ({ config, section: seccionPasada, sections }) => {
  // Sección del pie: la pasada o la de la lista de secciones.
  const section = seccionPasada || sections?.find((s) => s.tipoPlantilla === "footer" || s.idSeccion === "sec-footer");
  const pieOculto = section?.activo === false;
  const enlacesPie = [
    { href: "/#inicio", texto: "Inicio" },
    { href: "/#tienda", texto: "Tienda Holística & Minerales" },
    { href: "/#carta-terapias", texto: "Carta de Terapias & Sesiones" },
    { href: "/#sobre-mi", texto: "Sobre el Espacio & Filosofía" },
    { href: "/sobre-mi", texto: "Sobre mí: Pepi, tu terapeuta" },
    { href: "/#faq", texto: "Preguntas Frecuentes" },
  ].filter((l) => !enlaceOculto(sections || [], l.href));
  const fContenido = section?.contenido || {};
  // Los datos de contacto salen de Ajustes del TPV (config). Los de la sección del pie solo si faltan,
  // porque ahí quedaban datos de ejemplo (teléfono 600 123 456, otro email).
  const marca = (t: string) => (t || "").replace(/blanco\s+y\s+negro/gi, "Blanco Negro");
  const nombre = marca(config.name || fContenido.nombre || "Blanco Negro");
  const tagline = fContenido.tagline || config.tagline || "Terapias Holísticas y Bienestar · Boiro";
  const descripcion = marca(fContenido.descripcion) || DESCRIPCION_NEGOCIO ||
    "Espacio dedicado a la reconexión profunda entre cuerpo, mente y alma. Terapias naturales, productos conscientes y bienestar integral.";
  const direccion = config.address || fContenido.direccion || "Rúa Estatuto de Galicia, 39";
  const ciudad = config.city || fContenido.ciudad || "Boiro (A Coruña)";
  const telefono = config.phoneDisplay || config.phone || "643 630 421";
  const email = config.email || "info@blanconegro.es";
  const horario = config.schedule || "";
  // Aviso legal fijo (solo servicios que se ofrecen).
  const disclaimerLegal =
    `Las terapias y actividades ofrecidas en ${nombre} (quiromasaje y Reiki) son herramientas de bienestar integral, relajación y desarrollo personal. En ningún caso constituyen un acto médico oficial ni pretenden diagnosticar, tratar o sustituir tratamientos médicos, farmacológicos o psicológicos convencionales.`;

  return (
    <>
    <div className="bg-[#f7fbef]"><BrushWaves /></div>
    <footer className={`bg-[#14392a] text-[#cfd6d1] ${pieOculto ? "pt-4" : "pt-16"} pb-12 border-t border-[#235a42]`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {!pieOculto && (<>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#235a42]">
          
          {/* Logo y lema */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#f1faea] border border-[#7fd6c2]/40 overflow-hidden flex items-center justify-center flex-shrink-0">
                <Image
                  src="/brand/logo-tarjeta-160.webp"
                unoptimized
                  alt={`Logo ${nombre}`}
                  width={40}
                  height={40}
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/brand/rotulo-blanco.svg"
                  alt={nombre}
                  width={2048}
                  height={493}
                  className="h-9 w-auto block mb-1"
                />
                <span className="text-[11px] text-[#7fd6c2] tracking-wider uppercase font-medium block">
                  {tagline}
                </span>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-[#95a39a] leading-relaxed max-w-sm">
              {descripcion}
            </p>
          </div>

          {/* Enlaces de navegación */}
          <div className="md:col-span-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#7fd6c2] mb-4">
              Navegación Rápida
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm">
              {enlacesPie.map((l) => (
                <li key={l.href}>
                  {l.href.startsWith("/#") ? (
                    <a href={l.href} className="hover:text-white transition-colors">{l.texto}</a>
                  ) : (
                    <Link href={l.href} className="hover:text-white transition-colors">{l.texto}</Link>
                  )}
                </li>
              ))}
              <li>
                <a
                  href={`https://wa.me/${config.whatsapp || "34643630421"}?text=${encodeURIComponent(
                    `Hola ${nombre}, quisiera agendar una cita o hacer una consulta.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#7fd6c2] hover:text-white transition-colors font-medium flex items-center gap-1 mt-3"
                >
                  <span>Pedir Cita por WhatsApp →</span>
                </a>
              </li>
            </ul>
          </div>

          {/* Contacto directo */}
          <div className="md:col-span-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#7fd6c2] mb-4">
              Visitas y Citas
            </h4>
            <p className="text-xs sm:text-sm text-[#cfd6d1] mb-1">{direccion}</p>
            <p className="text-xs text-[#95a39a] mb-3">{ciudad}</p>
            {horario && (
              <p className="text-xs text-[#7fd6c2]/90 mb-3 bg-[#2a352e] p-2 rounded-lg border border-[#37453d]">
                <strong className="text-white block mb-0.5">Horario:</strong>
                {horario}
              </p>
            )}
            <p className="text-xs text-[#95a39a] mb-1">
              Teléfono:{" "}
              <a href={`tel:${telefono.replace(/\s+/g, '')}`} className="text-white hover:text-[#7fd6c2] transition-colors font-bold">
                {telefono}
              </a>
            </p>
            <p className="text-xs text-[#95a39a]">
              Email:{" "}
              <a href={`mailto:${email}`} className="text-white hover:text-[#7fd6c2] transition-colors font-bold">
                {email}
              </a>
            </p>
          </div>

        </div>

        {/* Disclaimer médico / holístico ético */}
        <div className="py-6 border-b border-[#235a42] text-[11px] text-[#7a8880] leading-relaxed">
          <p>
            <strong className="text-[#a1b0a7]">Aviso Legal Terapéutico:</strong>{" "}
            {disclaimerLegal}
          </p>
        </div>

        </>)}

        {/* Créditos y Copyright */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#7a8880]">
          <div className="flex flex-col items-center sm:items-start gap-2">
            <p>© {new Date().getFullYear()} {nombre}. Todos los derechos reservados.</p>
            <nav aria-label="Textos legales" className="flex flex-wrap justify-center sm:justify-start gap-x-4 gap-y-1">
              <Link href="/aviso-legal" className="hover:text-white transition-colors">Aviso legal</Link>
              <Link href="/privacidad" className="hover:text-white transition-colors">Privacidad</Link>
              <Link href="/cookies" className="hover:text-white transition-colors">Cookies</Link>
              <Link href="/condiciones" className="hover:text-white transition-colors">Reservas y devoluciones</Link>
            </nav>
          </div>
          <div className="flex items-center gap-1">
            <span>Hecho con</span>
            <Heart className="w-3.5 h-3.5 text-[#7fd6c2] fill-[#7fd6c2]" />
            <span>para el bienestar consciente</span>
          </div>
        </div>

      </div>
    </footer>
    </>
  );
};
