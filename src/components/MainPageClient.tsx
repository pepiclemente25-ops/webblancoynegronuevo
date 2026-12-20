"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { euros } from "@/lib/precio";
import { enlaceOculto } from "@/lib/secciones";
import { BotonCompartir } from "@/components/BotonCompartir";
import { conSlugs, SITE_URL } from "@/lib/site";
import {
  WebData,
  ShopProduct,
  Therapy,
  WebSectionItem,
  FamiliaItem,
  BienestarPropositoItem,
  ExperienciaEstrellaData,
} from "@/types/content";
import {
  defaultExperienciaEstrella,
} from "@/lib/content";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { Footer } from "@/components/Footer";
import { BookingModal } from "@/components/BookingModal";
import { useCart } from "@/context/CartContext";
import {
  ShoppingBag,
  Sparkles,
  Search,
  CheckCircle2,
  Calendar,
  ChevronRight,
  ChevronLeft,
  ChevronsRight,
  ChevronsLeft,
  ArrowUpDown,
  Store,
  HelpCircle,
  ChevronDown,
  X,
  Plus,
  Minus,
  Eye,
  RotateCcw,
  MessageCircle,
  Maximize2,
} from "lucide-react";
import Image from "next/image";
import { FotoAmpliada } from "@/components/FotoAmpliada";
import { subirAlListado } from "@/lib/subirAlListado";
import Link from "next/link";

interface MainPageClientProps {
  data: WebData;
}

type SortOption = "featured" | "price-asc" | "price-desc" | "name-asc" | "name-desc";
type MasterTabOption = "all" | "products" | "services" | "gifts";
type FilterType = "all" | "products" | "services";

/** Por ahora no hay envíos: se ocultan los textos de la ficha que hablan de envío o entrega a domicilio. */
const hablaDeEnvio = (t?: string) => /env[ií]o|domicilio|24-48/i.test(t || "");

export const MainPageClient: React.FC<MainPageClientProps> = ({ data }) => {
  const { addToCart, comprasActivas: PURCHASES_ENABLED } = useCart();

  const products = data.products || [];
  const therapies = data.therapies || [];
  const config = data.config;

  // Extracción canónica de secciones predefinidas
  const heroSection = data.sections?.find((s) => s.tipoPlantilla === "hero" || s.idSeccion === "sec-hero");
  const garantiasSection = data.sections?.find((s) => s.tipoPlantilla === "garantias" || s.idSeccion === "sec-garantias");
  const tiendaSection = data.sections?.find((s) => s.tipoPlantilla === "tienda" || s.idSeccion === "sec-tienda");
  const bienestarSection = data.sections?.find((s) => s.tipoPlantilla === "bienestar" || s.idSeccion === "sec-bienestar");
  const terapiasSection = data.sections?.find((s) => s.tipoPlantilla === "terapias" || s.idSeccion === "sec-terapias");
  const aboutSection = data.sections?.find((s) => s.tipoPlantilla === "sobre_mi" || s.idSeccion === "sec-sobre-mi");
  const faqSection = data.sections?.find((s) => s.tipoPlantilla === "faq" || s.idSeccion === "sec-faq");
  const footerSection = data.sections?.find((s) => s.tipoPlantilla === "footer" || s.idSeccion === "sec-footer");

  // Familias, Bienestares y Experiencia Estrella configurados o defaults
  const activeFamilias = useMemo(() => {
    const list = data.familias || [];
    return list.filter((f) => {
      // 1. Si es 'Sin asignación' o está explícitamente desactivada
      if (f.id === 'sin-asignacion' || f.id === 'sin_asignacion' || (f.nombre && f.nombre.toLowerCase().includes('sin asignaci'))) return false;
      if (f.activa === false) return false;
      
      const modo = f.modoVisibilidad || 'auto';
      if (modo === 'ocultar') return false;
      if (modo === 'mostrar') return true;

      // 2. Modo 'auto': ocultar si no tiene ningún producto asignado
      const count = products.filter(
        (p) => p.familiaId === f.id || p.category === f.id || p.familiaNombre?.toLowerCase() === f.nombre.toLowerCase()
      ).length;
      return count > 0;
    });
  }, [data.familias, products]);

  const activeBienestares = useMemo(() => {
    const baseList = data.bienestares && data.bienestares.length > 0
      ? data.bienestares.filter((b) => b.activo !== false).sort((a, b) => (a.orden || 0) - (b.orden || 0))
      : [];

    const bloques = bienestarSection?.contenido?.bloques;
    if (Array.isArray(bloques) && bloques.length > 0) {
      return baseList.map((b, idx) => {
        const override = bloques.find((blk: any) => blk.id === b.id) || bloques[idx];
        if (override) {
          return {
            ...b,
            nombre: override.titulo || override.nombre || b.nombre,
            subtitulo: override.subtitulo || b.subtitulo,
            descripcion: override.desc || override.descripcion || b.descripcion,
            icono: override.icono || b.icono,
          };
        }
        return b;
      });
    }
    return baseList;
  }, [data.bienestares, bienestarSection]);

  // Guía de Bienestar: los propósitos marcados como visibles en el TPV (aunque aún no tengan artículos).
  const guiaBienestares = activeBienestares;

  const activeExperienciaEstrella = useMemo(() => {
    const base = data.experienciaEstrella || defaultExperienciaEstrella;
    const tCont = terapiasSection?.contenido;
    // Lo que se edita en el TPV (Terapias & Cuidados > Experiencia Estrella) manda.
    // Los textos de la sección de Diseño Web solo se usan si el TPV aún no la ha guardado.
    if (!base.desdeTpv && (tCont?.estrellaTitulo || tCont?.estrellaDescripcion)) {
      let parsedPrice = base.precio;
      if (tCont.estrellaPrecio) {
        const num = parseFloat(String(tCont.estrellaPrecio).replace("€", "").replace(",", ".").trim());
        if (!isNaN(num)) parsedPrice = num;
      }
      return {
        ...base,
        badge: tCont.estrellaBadge || base.badge,
        titulo: tCont.estrellaTitulo || base.titulo,
        descripcion: tCont.estrellaDescripcion || base.descripcion,
        duracion: tCont.estrellaDuracion || base.duracion,
        precio: parsedPrice,
        botonTexto: tCont.estrellaBotonTexto || base.botonTexto,
      };
    }
    return base;
  }, [data.experienciaEstrella, terapiasSection]);

  // Pestaña maestra de catálogo (Captura 1)
  const [masterTab, setMasterTab] = useState<MasterTabOption>("all");

  // Filtros de Familia y Bienestar (Captura 2)
  const [selectedFamilia, setSelectedFamilia] = useState<string>("all");
  const [selectedBienestaresFilter, setSelectedBienestaresFilter] = useState<string[]>([]);
  const [filterType, setFilterType] = useState<FilterType>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("featured");

  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  // Al cambiar de página se lleva al cliente al principio del listado (no arriba del todo)
  const listadoRef = useRef<HTMLDivElement | null>(null);
  const subirTrasPaginar = useRef(false);
  useEffect(() => {
    if (!subirTrasPaginar.current) return;
    subirTrasPaginar.current = false;
    subirAlListado(listadoRef.current);
  }, [currentPage]);
  const [itemsPerPage, setItemsPerPage] = useState<number>(12);

  // Estados de modales y compras
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [bookingServiceName, setBookingServiceName] = useState<string | undefined>(undefined);
  const [addedProductId, setAddedProductId] = useState<string | null>(null);
  const [isFaqOpen, setIsFaqOpen] = useState(false);

  // Modal de Producto Ampliado y Carrusel de 3 segundos
  const [selectedProduct, setSelectedProduct] = useState<ShopProduct | null>(null);
  const [currentImgIndex, setCurrentImgIndex] = useState(0);
  const [isCarouselPaused, setIsCarouselPaused] = useState(false);
  const [fotoAmpliadaAbierta, setFotoAmpliadaAbierta] = useState(false);
  const [modalQuantity, setModalQuantity] = useState(1);
  const [modalJustAdded, setModalJustAdded] = useState(false);

  // Manejo de imágenes fallback
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const DEFAULT_FALLBACK_IMG =
    "https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=800&q=80";

  // Conteo dinámico de categorías maestras (Captura 1)
  const countAll = products.length;
  const countProducts = useMemo(
    () => products.filter((p) => !p.esServicio && p.category !== "terapias").length,
    [products]
  );
  const countServices = useMemo(
    () => products.filter((p) => p.esServicio || p.category === "terapias").length,
    [products]
  );
  const countGifts = useMemo(
    () =>
      products.filter(
        (p) =>
          p.category === "bonos" ||
          p.name.toLowerCase().includes("bono") ||
          p.name.toLowerCase().includes("regalo")
      ).length || 3,
    [products]
  );

  // Conteo de productos por Familia (1 vez por producto por cada familia activa)
  const familiaCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    activeFamilias.forEach((fam) => {
      const famIdLower = (fam.id || "").toLowerCase();
      const famNomLower = (fam.nombre || "").toLowerCase();
      counts[fam.id] = products.filter((p) => {
        const pFamId = (p.familiaId || "").toLowerCase();
        const pCat = (p.category || "").toLowerCase();
        const pFamNom = (p.familiaNombre || "").toLowerCase();
        return (
          pFamId === famIdLower ||
          pCat === famIdLower ||
          (pFamNom && pFamNom === famNomLower)
        );
      }).length;
    });
    return counts;
  }, [products, activeFamilias]);

  // Filtrado y ordenación
  const filteredAndSortedProducts = useMemo(() => {
    let result = products.filter((product) => {
      // 1. Filtro por Pestaña Maestra (Captura 1)
      if (masterTab === "products" && product.esServicio) return false;
      if (masterTab === "services" && !product.esServicio && product.category !== "terapias")
        return false;
      if (masterTab === "gifts") {
        const isGift =
          product.category === "bonos" ||
          product.name.toLowerCase().includes("bono") ||
          product.name.toLowerCase().includes("regalo");
        if (!isGift) return false;
      }

      // 2. Filtro por Familia de Productos (Captura 2)
      if (selectedFamilia !== "all") {
        const matchFam =
          product.familiaId === selectedFamilia ||
          product.familiaNombre?.toLowerCase() === selectedFamilia.toLowerCase() ||
          product.category === selectedFamilia;
        if (!matchFam) return false;
      }

      // 3. Filtro por Bienestar Propósitos
      if (selectedBienestaresFilter.length > 0) {
        const matchAnyBienestar = selectedBienestaresFilter.some(
          (bId) =>
            product.bienestarId === bId ||
            (product.bienestarIds && product.bienestarIds.includes(bId)) ||
            (bId === "calma-ansiedad" &&
              (product.category === "aromaterapia" ||
                product.benefits?.some(
                  (b) => b.toLowerCase().includes("calm") || b.toLowerCase().includes("relaj")
                ))) ||
            (bId === "energia-vitalidad" &&
              (product.category === "minerales" ||
                product.benefits?.some(
                  (b) => b.toLowerCase().includes("energ") || b.toLowerCase().includes("vital")
                ))) ||
            (bId === "armonizacion-hogar" &&
              (product.category === "armonizacion" ||
                product.category === "inciensos" ||
                product.benefits?.some(
                  (b) => b.toLowerCase().includes("limpieza") || b.toLowerCase().includes("hogar")
                ))) ||
            (bId === "abundancia-prosperidad" &&
              (product.category === "velas" ||
                product.benefits?.some(
                  (b) =>
                    b.toLowerCase().includes("abundanc") || b.toLowerCase().includes("prosper")
                )))
        );
        if (!matchAnyBienestar) return false;
      }

      // 4. Filtro por Tipo secundario
      if (filterType === "products" && product.esServicio) return false;
      if (
        filterType === "services" &&
        !product.esServicio &&
        product.category !== "terapias"
      ) {
        return false;
      }

      // 5. Búsqueda por texto
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchesSearch =
          product.name.toLowerCase().includes(query) ||
          product.shortDescription.toLowerCase().includes(query) ||
          product.fullDescription.toLowerCase().includes(query) ||
          (product.categoryLabel && product.categoryLabel.toLowerCase().includes(query)) ||
          (product.familiaNombre && product.familiaNombre.toLowerCase().includes(query)) ||
          (product.benefits && product.benefits.some((b) => b.toLowerCase().includes(query)));
        if (!matchesSearch) return false;
      }

      return true;
    });

    // Ordenación
    result = [...result].sort((a, b) => {
      if (sortBy === "price-asc") return a.price - b.price;
      if (sortBy === "price-desc") return b.price - a.price;
      if (sortBy === "name-asc") return a.name.localeCompare(b.name, "es");
      if (sortBy === "name-desc") return b.name.localeCompare(a.name, "es");
      if (a.badge && !b.badge) return -1;
      if (!a.badge && b.badge) return 1;
      return 0;
    });

    return result;
  }, [
    products,
    masterTab,
    selectedFamilia,
    selectedBienestaresFilter,
    filterType,
    searchQuery,
    sortBy,
  ]);

  // Resetear página al cambiar filtros
  useEffect(() => {
    setCurrentPage(1);
  }, [
    masterTab,
    selectedFamilia,
    selectedBienestaresFilter,
    filterType,
    searchQuery,
    sortBy,
    itemsPerPage,
  ]);

  // Cálculo de Paginación
  const totalItems = filteredAndSortedProducts.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, totalItems);
  const currentPaginatedProducts = filteredAndSortedProducts.slice(startIndex, endIndex);

  // Imágenes activas para el modal de producto
  const activeProductImages = useMemo(() => {
    if (!selectedProduct) return [];
    let list: string[] = [];
    if (selectedProduct.images && selectedProduct.images.length > 0) {
      list = selectedProduct.images;
    } else if (selectedProduct.imageUrl) {
      list = [selectedProduct.imageUrl];
    } else {
      list = [DEFAULT_FALLBACK_IMG];
    }
    return list.map((img, idx) => {
      const key = `${selectedProduct.id}-modal-${idx}`;
      return failedImages[key] ? DEFAULT_FALLBACK_IMG : img;
    });
  }, [selectedProduct, failedImages]);

  // Rotación automática cada 3 segundos (pausable por hover)
  useEffect(() => {
    if (!selectedProduct || activeProductImages.length <= 1 || isCarouselPaused || fotoAmpliadaAbierta) return;

    const timer = setInterval(() => {
      setCurrentImgIndex((prev) => (prev + 1) % activeProductImages.length);
    }, 3000);

    return () => clearInterval(timer);
  }, [selectedProduct, activeProductImages.length, isCarouselPaused, fotoAmpliadaAbierta]);

  // Navegación por teclado (Esc para cerrar, flechas para navegar fotos)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!selectedProduct) return;
      if (e.key === "Escape") {
        setSelectedProduct(null);
      } else if (e.key === "ArrowLeft" && activeProductImages.length > 1) {
        setCurrentImgIndex(
          (prev) => (prev - 1 + activeProductImages.length) % activeProductImages.length
        );
      } else if (e.key === "ArrowRight" && activeProductImages.length > 1) {
        setCurrentImgIndex((prev) => (prev + 1) % activeProductImages.length);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedProduct, activeProductImages.length]);

  // Dirección propia de cada producto (/producto/slug), igual que las fichas del servidor (lib/seo.ts).
  const slugPorProducto = useMemo(() => {
    const m = new Map<string, string>();
    if (tiendaSection?.activo === false) return m;
    const soloProductos = (data.products || []).filter((p) => !p.esServicio && p.category !== "terapias");
    conSlugs(soloProductos, (p) => p.name, (p) => p.id).forEach(({ slug, item }) => m.set(item.id, slug));
    return m;
  }, [data.products, tiendaSection]);
  const urlProducto = (p: ShopProduct) => {
    const slug = slugPorProducto.get(p.id);
    return slug ? `${SITE_URL}/producto/${slug}` : "";
  };

  // Al abrir la ventana de un producto, la barra de direcciones muestra su enlace; al cerrarla, vuelve.
  // El botón "atrás" del móvil cierra la ventana en vez de salir de la web.
  const historialProducto = useRef(false);
  useEffect(() => {
    const slug = selectedProduct ? slugPorProducto.get(selectedProduct.id) : undefined;
    if (slug) {
      const ruta = `/producto/${slug}`;
      if (!historialProducto.current) {
        window.history.pushState({ ...window.history.state, bynProducto: true }, "", ruta);
        historialProducto.current = true;
      } else if (window.location.pathname !== ruta) {
        window.history.replaceState({ ...window.history.state, bynProducto: true }, "", ruta);
      }
    } else if (historialProducto.current) {
      historialProducto.current = false;
      if (window.history.state?.bynProducto) window.history.back();
    }
  }, [selectedProduct, slugPorProducto]);
  useEffect(() => {
    const alVolver = () => {
      if (historialProducto.current && !window.history.state?.bynProducto) {
        historialProducto.current = false;
        setSelectedProduct(null);
      }
    };
    window.addEventListener("popstate", alVolver);
    return () => window.removeEventListener("popstate", alVolver);
  }, []);

  const handleOpenProduct = (product: ShopProduct) => {
    setSelectedProduct(product);
    setFotoAmpliadaAbierta(false);
    setCurrentImgIndex(0);
    setIsCarouselPaused(false);
    setModalQuantity(1);
    setModalJustAdded(false);
  };

  const handleAddToCart = (product: ShopProduct) => {
    addToCart(product, 1);
    setAddedProductId(product.id);
    setTimeout(() => {
      setAddedProductId(null);
    }, 1800);
  };

  const handleModalAddToCart = () => {
    if (!selectedProduct) return;
    addToCart(selectedProduct, modalQuantity);
    setModalJustAdded(true);
    setTimeout(() => setModalJustAdded(false), 2000);
  };

  const handleResetFilters = () => {
    setMasterTab("all");
    setSelectedFamilia("all");
    setSelectedBienestaresFilter([]);
    setFilterType("all");
    setSearchQuery("");
    setSortBy("featured");
  };

  const handleOpenBooking = (serviceName?: string) => {
    setBookingServiceName(serviceName);
    setIsBookingOpen(true);
  };

  const handleSelectBienestarCard = (bienestarId: string) => {
    setSelectedBienestaresFilter([bienestarId]);
    setSelectedFamilia("all");
    setMasterTab("all");
    setFilterType("all");
    const tiendaEl = document.getElementById("tienda");
    if (tiendaEl) {
      tiendaEl.scrollIntoView({ behavior: "smooth" });
    }
  };

  const getServiceDuration = (item: any): string | undefined => {
    if (item.duracionMinutos) return `${item.duracionMinutos} min`;
    if (item.duration) return item.duration;
    return undefined;
  };

  // Terapias y Cuidados divididos en 2 columnas
  const terapiasHolisticas = useMemo(() => {
    const dbItems = products
      .filter((p) => p.esServicio && p.tipoServicio === "terapia" && p.publicadoWeb !== false)
      .sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));
    return dbItems;
  }, [products]);

  const cuidadosManuales = useMemo(() => {
    const dbItems = products
      .filter((p) => p.esServicio && p.tipoServicio === "cuidado" && p.publicadoWeb !== false)
      .sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));
    return dbItems;
  }, [products]);

  // Si en el TPV todas las terapias y cuidados están ocultos, la web no enseña la carta.
  const hayServiciosWeb = terapiasHolisticas.length > 0 || cuidadosManuales.length > 0;

  // Google Maps con la dirección de Ajustes del TPV (los enlaces guardados en secciones eran genéricos).
  const mapaUrl = useMemo(() => {
    const dir = [config.address, config.city].filter(Boolean).join(", ");
    return dir
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(dir)}`
      : config.googleMapsUrl;
  }, [config.address, config.city, config.googleMapsUrl]);

  // Foto de la sección "El espacio": la de Pepi, salvo que en el TPV se haya subido una foto propia
  // (las fotos de ejemplo de Unsplash no cuentan).
  const fotoSobreMi = useMemo(() => {
    const propia = [aboutSection?.imagen, aboutSection?.contenido?.imagenUrl, aboutSection?.contenido?.therapistImg]
      .find((u) => typeof u === "string" && u.trim() !== "" && !u.includes("images.unsplash.com"));
    return propia || "/sobre-mi/josefa-clemente-pepi.jpg";
  }, [aboutSection]);

  // Secciones extra personalizadas creadas por el usuario
  const extraSections = useMemo(() => {
    const standardIds = ["sec-hero", "sec-garantias", "sec-tienda", "sec-bienestar", "sec-terapias", "sec-sobre-mi", "sec-faq", "sec-footer"];
    const standardTypes = ["hero", "garantias", "tienda", "bienestar", "terapias", "sobre_mi", "faq", "footer"];
    return (data.sections || []).filter(
      (s) => !standardIds.includes(s.idSeccion || s.id) && !standardTypes.includes(s.tipoPlantilla) && s.activo !== false
    );
  }, [data.sections]);

  // Reserva directa por WhatsApp con mensaje personalizado con el nombre del servicio
  const handleWhatsAppBooking = (serviceTitle?: string) => {
    const cleanPhone = (config.whatsapp || "34643630421").replace(/[^0-9]/g, "");
    const customTemplate = terapiasSection?.contenido?.mensajeWhatsappTemplate;
    let messageText = "";
    if (customTemplate && serviceTitle) {
      messageText = customTemplate.replace("{servicio}", serviceTitle);
    } else if (serviceTitle) {
      messageText = `Hola, me gustaría reservar una cita para "${serviceTitle}". ¿Qué disponibilidad tenéis?`;
    } else {
      messageText = "Hola, me gustaría reservar una cita en Blanco Negro. ¿Qué disponibilidad tenéis?";
    }
    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(messageText)}`;
    window.open(url, "_blank");
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-[#f7fbef] text-[#212924] scroll-smooth">
      {/* Cañas de bambú zen ambientales fijas en los bordes */}
      <div className="hidden lg:block fixed inset-y-0 left-0 w-32 xl:w-44 pointer-events-none z-0 opacity-25 xl:opacity-35 overflow-hidden select-none [filter:sepia(1)_hue-rotate(55deg)_saturate(3.2)]">
        <Image
          src="/brand/bamboo-left.webp"
          alt=""
          fill
          className="object-cover object-left"
          priority
        />
      </div>
      <div className="hidden lg:block fixed inset-y-0 right-0 w-32 xl:w-44 pointer-events-none z-0 opacity-25 xl:opacity-35 overflow-hidden select-none [filter:sepia(1)_hue-rotate(55deg)_saturate(3.2)]">
        <Image
          src="/brand/bamboo-right.webp"
          alt=""
          fill
          className="object-cover object-right"
          priority
        />
      </div>

      {/* 1. NAVBAR OFICIAL */}
      <Navbar config={config} sections={data.sections} onOpenBooking={handleOpenBooking} />

      <main className="flex-1 relative z-10">
        {/* 2. HERO PRINCIPAL CON ESTRUCTURA DEL PROTOTIPO Y BANDA DE GARANTÍAS */}
        <Hero
          config={config}
          section={heroSection}
          garantiasSection={garantiasSection}
          sections={data.sections}
          onOpenBooking={() => handleOpenBooking()}
        />

        {/* ================= SECCIÓN 3: TIENDA INTEGRAL (CAPTURA 1 Y CAPTURA 2) ================= */}
        {tiendaSection?.activo !== false && (
        <section id="tienda" className="py-12 md:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          {/* CABECERA PRINCIPAL (CAPTURA 1) */}
          <div className="text-center max-w-3xl mx-auto mb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#e3f5e0] text-[#237a2d] text-xs font-bold uppercase tracking-wider mb-3">
              <span>{tiendaSection?.contenido?.badge || "✨ ESPACIO BOTÁNICO, MINERALES & SESIONES"}</span>
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl font-bold text-[#103324] tracking-tight leading-snug uppercase">
              {tiendaSection?.contenido?.titulo || tiendaSection?.titulo || "Herramientas de autocuidado y purificación energética para el día a día"}
            </h2>
            <p className="text-xs sm:text-sm text-[#5f7467] mt-3 max-w-2xl mx-auto leading-relaxed">
              {tiendaSection?.contenido?.descripcion || tiendaSection?.subtitulo || "Elementos consagrados para tu práctica personal en casa, terapias de cabina con Pepi en Boiro y bonos para regalar bienestar."}
            </p>
          </div>

          {/* ================= SELECTOR DE CATEGORÍAS (SIN SCROLL HORIZONTAL / RESPONSIVE) ================= */}
          <div className="mb-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#6e7d73]">
                CATEGORÍAS DE PRODUCTOS
              </span>
              {selectedFamilia !== "all" && (
                <button
                  onClick={() => setSelectedFamilia("all")}
                  className="text-[11px] text-[#2f9a3b] font-semibold hover:underline cursor-pointer flex items-center gap-1"
                >
                  <span>Mostrar todas</span>
                  <RotateCcw className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Contenedor adaptativo: Carrusel deslizante suave en móvil + Rejilla uniforme bien alineada en desktop */}
            <div className="w-full bg-[#d3ebcf] rounded-2xl sm:rounded-3xl p-1.5 sm:p-2 shadow-inner">
              <div className="flex sm:flex-wrap items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar py-0.5 px-0.5 scroll-smooth">
                <button
                  type="button"
                  onClick={() => setSelectedFamilia("all")}
                  className={`px-3.5 sm:px-4 py-2 rounded-xl sm:rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 shrink-0 sm:shrink ${
                    selectedFamilia === "all"
                      ? "bg-white text-[#103324] shadow-sm"
                      : "text-[#4a584f] hover:text-[#103324] hover:bg-white/40"
                  }`}
                >
                  <span className="whitespace-nowrap">Todos</span>
                  <span className="text-[11px] opacity-75">({products.length})</span>
                </button>

                {activeFamilias.map((fam) => {
                  const isSelected = selectedFamilia === fam.id;
                  const count = familiaCounts[fam.id] || 0;
                  return (
                    <button
                      key={fam.id}
                      type="button"
                      onClick={() => setSelectedFamilia(fam.id)}
                      className={`px-3.5 sm:px-4 py-2 rounded-xl sm:rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 shrink-0 sm:shrink ${
                        isSelected
                          ? "bg-white text-[#103324] shadow-sm"
                          : "text-[#4a584f] hover:text-[#103324] hover:bg-white/40"
                      }`}
                    >
                      <span className="whitespace-nowrap">{fam.nombre}</span>
                      <span className="text-[11px] opacity-75">({count})</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ================= BARRA DE CONTROLES INTEGRADA (CAPTURA 2) ================= */}
          <div className="bg-white rounded-2xl border border-[#d3ebcf] p-3 sm:p-4 shadow-2xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 mb-6">
            {/* Buscador directo y botón Limpiar Filtros a su derecha */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 max-w-xl">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#718276] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por nombre, categoría o beneficio..."
                  className="w-full pl-9 pr-8 py-2 text-xs rounded-xl bg-[#f7fbef] border border-[#c5e0c1] text-[#212924] placeholder:text-gray-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2f9a3b]"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-400 hover:text-gray-600 font-bold px-1 cursor-pointer"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Botón Limpiar filtros verde tipo Pedir Cita a la derecha del buscador */}
              {(selectedFamilia !== "all" ||
                selectedBienestaresFilter.length > 0 ||
                searchQuery.trim() ||
                sortBy !== "featured") && (
                <button
                  onClick={handleResetFilters}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#2f9a3b] text-white font-medium text-xs shadow-sm hover:bg-[#237a2d] hover:shadow transition-all duration-200 cursor-pointer shrink-0 animate-fadeIn"
                  title="Limpiar todos los filtros"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#7fd6c2]" />
                  <span>Limpiar filtros</span>
                </button>
              )}
            </div>

            {/* Controles secundarios */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs">
              {/* Selector de Ordenación */}
              <div className="flex items-center gap-1.5 bg-[#f7fbef] border border-[#c5e0c1] px-3 py-1.5 rounded-xl">
                <ArrowUpDown className="w-3.5 h-3.5 text-[#2f9a3b]" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="bg-transparent text-xs text-[#212924] font-medium focus:outline-none cursor-pointer"
                >
                  <option value="featured">Destacados</option>
                  <option value="price-asc">Precio: menor a mayor</option>
                  <option value="price-desc">Precio: mayor a menor</option>
                  <option value="name-asc">Nombre: A - Z</option>
                  <option value="name-desc">Nombre: Z - A</option>
                </select>
              </div>

              {/* Selector por página */}
              <div className="flex items-center gap-1.5 text-[#6e7d73] pl-2 border-l border-[#d3ebcf]">
                <span>Ver:</span>
                <select
                  value={itemsPerPage}
                  onChange={(e) => setItemsPerPage(Number(e.target.value))}
                  className="bg-[#f7fbef] border border-[#c5e0c1] rounded-lg px-2 py-1 text-xs text-[#212924] focus:outline-none cursor-pointer font-medium"
                >
                  <option value={8}>8</option>
                  <option value={12}>12</option>
                  <option value={24}>24</option>
                  <option value={999}>Todos</option>
                </select>
              </div>
            </div>
          </div>

          {/* Resumen de artículos mostrados */}
          <div ref={listadoRef} className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#6e7d73] mb-6">
            <span>
              Mostrando{" "}
              <strong className="text-[#212924]">
                {totalItems > 0 ? `${startIndex + 1}–${endIndex}` : 0}
              </strong>{" "}
              de <strong className="text-[#212924]">{totalItems}</strong> artículos
              {totalItems !== products.length && ` (filtrado de ${products.length} totales)`}
            </span>
          </div>

          {/* ================= REJILLA DE PRODUCTOS ================= */}
          {products.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-3xl border border-[#d3ebcf] p-8 sm:p-12 max-w-lg mx-auto space-y-4 shadow-2xs">
              <div className="w-16 h-16 rounded-3xl bg-[#eff9e6] text-[#2f9a3b] mx-auto flex items-center justify-center shadow-inner">
                <Sparkles className="w-8 h-8 text-[#2f9a3b]" />
              </div>
              <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#212924]">
                Catálogo en Actualización
              </h3>
              <p className="text-xs sm:text-sm text-[#6e7d73] leading-relaxed max-w-sm mx-auto">
                Estamos renovando y preparando nuestros productos botánicos y herramientas de bienestar.
              </p>
            </div>
          ) : totalItems === 0 ? (
            <div className="text-center py-16 bg-white rounded-3xl border border-[#d3ebcf] p-8 max-w-md mx-auto space-y-3 shadow-2xs">
              <div className="w-14 h-14 rounded-full bg-[#eff9e6] text-[#2f9a3b] mx-auto flex items-center justify-center">
                <Search className="w-6 h-6 opacity-60" />
              </div>
              <h3 className="font-serif text-lg font-semibold text-[#212924]">
                No encontramos productos con ese filtro
              </h3>
              <p className="text-xs text-[#6e7d73]">
                Prueba con otro término o pulsa el botón para ver todo el catálogo.
              </p>
              <button
                onClick={handleResetFilters}
                className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2f9a3b] text-white text-xs font-semibold shadow-xs hover:bg-[#237a2d] transition-all cursor-pointer"
              >
                Ver todo el catálogo
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
              {currentPaginatedProducts.map((product) => {
                const isJustAdded = addedProductId === product.id;
                const isOutOfStock = !product.inStock && !product.esServicio;
                const cardImgSrc =
                  failedImages[product.id] || !product.imageUrl
                    ? DEFAULT_FALLBACK_IMG
                    : product.imageUrl;

                return (
                  <article
                    key={product.id}
                    onClick={() => handleOpenProduct(product)}
                    className="group flex flex-col bg-white rounded-2xl sm:rounded-3xl overflow-hidden border border-[#d3ebcf] shadow-2xs hover:shadow-md hover:border-[#cdeccb] transition-all duration-300 cursor-pointer"
                  >
                    {/* Imagen del producto con badge y overlay de clic */}
                    <div className="relative aspect-4/3 overflow-hidden bg-[#eff9e6]">
                      <Image
                        src={cardImgSrc}
                        alt={product.name}
                        fill
                        sizes="(max-width: 1024px) 50vw, 25vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                        onError={() => {
                          setFailedImages((prev) => ({ ...prev, [product.id]: true }));
                        }}
                        unoptimized={cardImgSrc.startsWith("data:")}
                      />
                      <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 text-[#212924] text-xs font-semibold shadow-md transform translate-y-2 group-hover:translate-y-0 transition-transform">
                          <Eye className="w-3.5 h-3.5 text-[#2f9a3b]" />
                          Ver fotos y detalles
                        </span>
                      </div>

                      {/* Badges superiores */}
                      <div className="absolute top-2 left-2 right-2 sm:top-3 sm:left-3 sm:right-3 flex items-center justify-between gap-1 pointer-events-none">
                        {product.badge ? (
                          <span className="px-2.5 py-1 rounded-full bg-[#2f9a3b]/90 backdrop-blur-xs text-[#7fd6c2] text-[10px] font-bold shadow-xs">
                            {product.badge}
                          </span>
                        ) : product.esServicio ? (
                          <span className="px-2.5 py-1 rounded-full bg-[#237a2d]/90 backdrop-blur-xs text-white text-[10px] font-semibold shadow-xs">
                            Sesión Presencial
                          </span>
                        ) : (
                          <span />
                        )}

                        {isOutOfStock && (
                          <span className="px-2.5 py-1 rounded-full bg-red-600/90 text-white text-[10px] font-bold shadow-xs">
                            Agotado
                          </span>
                        )}
                      </div>

                      {/* Compartir enlace del producto */}
                      {urlProducto(product) && (
                        <div className="absolute bottom-2 right-2 sm:bottom-3 sm:right-3 z-10">
                          <BotonCompartir url={urlProducto(product)} titulo={product.name} variante="icono" />
                        </div>
                      )}

                      {/* Familia / Categoría pill */}
                      <div className="absolute bottom-2 left-2 right-12 sm:bottom-3 sm:left-3 sm:right-auto">
                        <span className="inline-block max-w-full truncate px-2.5 py-0.5 rounded-full bg-white/95 backdrop-blur-xs text-[#212924] text-[10px] font-semibold shadow-2xs">
                          {(product.familiaNombre && !product.familiaNombre.toLowerCase().includes("sin asignaci")) ? product.familiaNombre : (product.categoryLabel && !product.categoryLabel.toLowerCase().includes("sin asignaci")) ? product.categoryLabel : "Bienestar"}
                        </span>
                      </div>
                    </div>

                    {/* Contenido de la tarjeta */}
                    <div className="p-3 sm:p-5 flex-1 flex flex-col justify-between space-y-3 sm:space-y-4">
                      <div className="space-y-2">
                        <h3 className="font-serif text-sm sm:text-base font-semibold text-[#212924] group-hover:text-[#2f9a3b] transition-colors line-clamp-2">
                          {product.name}
                        </h3>

                        <p className="hidden sm:block text-xs text-[#5e7065] line-clamp-2 leading-relaxed">
                          {product.shortDescription}
                        </p>

                        {/* Beneficios clave */}
                        {product.benefits && product.benefits.length > 0 && (
                          <div className="hidden sm:block pt-2 border-t border-[#eff9e6] space-y-1">
                            {product.benefits.slice(0, 2).map((b, i) => (
                              <div
                                key={i}
                                className="flex items-start gap-1.5 text-[11px] text-[#4a584f]"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#2f9a3b] flex-shrink-0 mt-0.5" />
                                <span className="line-clamp-1">{b}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Precio y Botón Añadir / Reservar */}
                      <div className="pt-3 border-t border-[#d3ebcf] flex flex-wrap items-center justify-between gap-2 sm:gap-3">
                        <div>
                          <div className="flex flex-wrap items-baseline gap-x-1.5">
                            <span className="text-base sm:text-xl font-serif font-bold text-[#212924]">
                              {euros(product.price)}
                            </span>
                            {product.originalPrice && (
                              <span className="text-xs text-gray-400 line-through">
                                {euros(product.originalPrice)}
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-[#718276] block">
                            {product.esServicio ? "Por sesión" : "IVA incluido"}
                          </span>
                        </div>

                        {product.esServicio ? (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenBooking(product.name);
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-[#eff9e6] hover:bg-[#d3ebcf] text-[#2f9a3b] font-semibold text-xs transition-all cursor-pointer border border-[#d3ebcf]"
                          >
                            <Calendar className="w-3.5 h-3.5" />
                            <span>Reservar</span>
                          </button>
                        ) : !PURCHASES_ENABLED ? null : (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAddToCart(product);
                            }}
                            disabled={isOutOfStock}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl text-xs font-semibold shadow-2xs transition-all cursor-pointer ${
                              isOutOfStock
                                ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                                : isJustAdded
                                ? "bg-[#25D366] text-white scale-105"
                                : "bg-[#2f9a3b] hover:bg-[#237a2d] text-white hover:shadow-xs"
                            }`}
                          >
                            {isJustAdded ? (
                              <>
                                <CheckCircle2 className="w-4 h-4" />
                                <span>¡Añadido!</span>
                              </>
                            ) : (
                              <>
                                <ShoppingBag className="w-4 h-4 text-[#7fd6c2]" />
                                <span>Añadir</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Paginación */}
          {totalPages > 1 && (
            <div className="mt-12 pt-6 border-t border-[#d3ebcf] flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs text-[#6e7d73] flex items-center gap-2">
                <span>
                  Página <strong className="text-[#212924] font-bold">{currentPage}</strong> de{" "}
                  <strong className="text-[#212924] font-bold">{totalPages}</strong>
                </span>
                <span className="hidden md:inline text-gray-300">•</span>
                <span className="hidden md:inline text-[11px] text-[#8c9c91]">
                  ({totalItems} artículos)
                </span>
              </div>

              {/* Botones de navegación */}
              <div className="flex items-center gap-1.5 max-w-full overflow-x-auto py-1">
                {totalPages > 5 && currentPage > 3 && (
                  <button
                    onClick={() => {
                      setCurrentPage(1);
                      subirTrasPaginar.current = true;
                    }}
                    className="hidden sm:flex p-2 rounded-xl border border-[#cfe6cb] bg-white text-[#4a584f] hover:bg-[#f1faea] transition-colors cursor-pointer"
                    title="Primera página"
                  >
                    <ChevronsLeft className="w-4 h-4" />
                  </button>
                )}

                <button
                  onClick={() => {
                    setCurrentPage((p) => Math.max(1, p - 1));
                    subirTrasPaginar.current = true;
                  }}
                  disabled={currentPage === 1}
                  className="p-2 rounded-xl border border-[#cfe6cb] bg-white text-[#4a584f] hover:bg-[#f1faea] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  title="Página anterior"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                {(() => {
                  const pages: (number | string)[] = [];
                  if (totalPages <= 5) {
                    for (let i = 1; i <= totalPages; i++) pages.push(i);
                  } else {
                    if (currentPage <= 3) {
                      pages.push(1, 2, 3, 4, "...", totalPages);
                    } else if (currentPage >= totalPages - 2) {
                      pages.push(1, "...", totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
                    } else {
                      pages.push(1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages);
                    }
                  }

                  return pages.map((p, idx) => {
                    if (typeof p === "string") {
                      return (
                        <span
                          key={`ellipsis-${idx}`}
                          className="w-7 sm:w-8 h-8 flex items-center justify-center text-xs text-[#8c9c91] font-bold select-none"
                        >
                          ...
                        </span>
                      );
                    }
                    const isCur = currentPage === p;
                    return (
                      <button
                        key={`page-${p}`}
                        onClick={() => {
                          setCurrentPage(p);
                          subirTrasPaginar.current = true;
                        }}
                        className={`w-7 sm:w-8 h-8 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          isCur
                            ? "bg-[#2f9a3b] text-white shadow-2xs scale-105"
                            : "bg-white border border-[#cfe6cb] text-[#4a584f] hover:bg-[#f1faea]"
                        }`}
                      >
                        {p}
                      </button>
                    );
                  });
                })()}

                <button
                  onClick={() => {
                    setCurrentPage((p) => Math.min(totalPages, p + 1));
                    subirTrasPaginar.current = true;
                  }}
                  disabled={currentPage === totalPages}
                  className="p-2 rounded-xl border border-[#cfe6cb] bg-white text-[#4a584f] hover:bg-[#f1faea] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  title="Página siguiente"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                {totalPages > 5 && currentPage < totalPages - 2 && (
                  <button
                    onClick={() => {
                      setCurrentPage(totalPages);
                      subirTrasPaginar.current = true;
                    }}
                    className="hidden sm:flex p-2 rounded-xl border border-[#cfe6cb] bg-white text-[#4a584f] hover:bg-[#f1faea] transition-colors cursor-pointer"
                    title="Última página"
                  >
                    <ChevronsRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
        )}

        {/* ================= SECCIÓN 4: GUÍA DE BIENESTAR CONSCIENTE ================= */}
        {bienestarSection?.activo !== false && (
          <section
            id="bienestar"
            className="py-16 bg-gradient-to-b from-white via-[#f1faea] to-white border-y border-[#d3ebcf] mb-16"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center max-w-3xl mx-auto mb-12">
                <span className="text-xs font-bold uppercase tracking-wider text-[#2f9a3b] bg-[#e3f5e0] px-3.5 py-1.5 rounded-full">
                  {bienestarSection?.contenido?.badge || "Guía de Bienestar Consciente"}
                </span>
                <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#103324] mt-3">
                  {bienestarSection?.contenido?.titulo || bienestarSection?.titulo || "Cómo integrar las herramientas de autocuidado en tu rutina"}
                </h2>
                <p className="text-xs sm:text-sm text-[#5f7467] mt-2.5 leading-relaxed">
                  {bienestarSection?.contenido?.descripcion || bienestarSection?.subtitulo || "Selecciona tu propósito vital para filtrar automáticamente los elementos consagrados que mejor acompañan tu proceso."}
                </p>
              </div>

              {guiaBienestares.length === 0 && (
                <div className="max-w-2xl mx-auto p-8 rounded-3xl bg-[#f1faea] border border-[#d3ebcf] text-center">
                  <p className="font-serif text-xl font-semibold text-[#1b261f]">Próximamente</p>
                  <p className="mt-2 text-sm text-gray-600">Estamos preparando la selección de artículos para cada propósito.</p>
                </div>
              )}
              {guiaBienestares.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {guiaBienestares.map((bienestar) => (
                  <div
                    key={bienestar.id}
                    className="bg-white rounded-3xl border border-[#d3ebcf] shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col justify-between group"
                  >
                    <div>
                      {/* Imagen con badge */}
                      <div className="aspect-16/10 w-full relative overflow-hidden bg-[#f1faea]">
                        {(() => {
                          const isInvalidUrl = !bienestar.imagenUrl || bienestar.imagenUrl.startsWith('/imagenes/') || bienestar.imagenUrl.startsWith('http://localhost');
                          const imgSrc = failedImages[`bienestar-${bienestar.id}`] || isInvalidUrl
                            ? DEFAULT_FALLBACK_IMG
                            : bienestar.imagenUrl;
                          return (
                            <Image
                              src={imgSrc}
                              alt={bienestar.nombre}
                              fill
                              sizes="(max-width: 768px) 100vw, 300px"
                              className="object-cover group-hover:scale-105 transition-transform duration-500"
                              unoptimized={imgSrc.startsWith("data:")}
                              onError={() => {
                                setFailedImages((prev) => ({ ...prev, [`bienestar-${bienestar.id}`]: true }));
                              }}
                            />
                          );
                        })()}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
                        <div className="absolute top-3 left-3">
                          <span className="px-3 py-1 rounded-full bg-white/95 backdrop-blur-xs text-[#1b4a37] text-[10px] font-bold shadow-xs">
                            {bienestar.subtitulo}
                          </span>
                        </div>
                        <div className="absolute bottom-3 left-3 right-3 text-white">
                          <p className="text-[11px] text-[#7fd6c2] font-semibold uppercase tracking-wider">
                            Propósito Vital
                          </p>
                          <p className="text-sm font-bold font-serif drop-shadow-xs">
                            {bienestar.nombre}
                          </p>
                        </div>
                      </div>

                      {/* Texto descriptivo */}
                      <div className="p-5 sm:p-6 space-y-2">
                        <h3 className="font-serif font-bold text-base text-gray-900 leading-snug">
                          {bienestar.nombre}
                        </h3>
                        <p className="text-xs text-gray-600 leading-relaxed">
                          {bienestar.descripcion}
                        </p>
                      </div>
                    </div>

                    {tiendaSection?.activo !== false && (
                    <div className="p-5 sm:p-6 pt-0">
                      <button
                        onClick={() => handleSelectBienestarCard(bienestar.id)}
                        className="w-full py-2.5 rounded-2xl bg-[#f1faea] hover:bg-[#2f9a3b] text-[#2f9a3b] hover:text-white text-xs font-bold transition-all flex items-center justify-center gap-2 group-hover:shadow-md cursor-pointer"
                      >
                        <span>Ver elementos en la tienda</span>
                        <span className="text-sm">→</span>
                      </button>
                    </div>
                    )}
                  </div>
                ))}
              </div>
              )}
            </div>
          </section>
        )}

        {/* ================= SECCIÓN 5: CARTA OFICIAL DE TERAPIAS & CUIDADOS (2 COLUMNAS) ================= */}
        {terapiasSection?.activo !== false && (
          <section
            id="carta-terapias"
            className="py-16 md:py-20 bg-white border-b border-[#d3ebcf] mb-16"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center max-w-3xl mx-auto mb-14">
                <span className="text-xs font-bold uppercase tracking-wider text-[#2f9a3b] bg-[#e3f5e0] px-3.5 py-1.5 rounded-full">
                  {terapiasSection?.contenido?.badge || "Centro Holístico en Boiro (A Coruña)"}
                </span>
                <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#103324] mt-3">
                  {terapiasSection?.contenido?.titulo || terapiasSection?.titulo || "Carta de Terapias & Cuidados"}
                </h2>
                <p className="text-xs sm:text-sm text-gray-600 mt-2.5 leading-relaxed">
                  {terapiasSection?.contenido?.descripcion || terapiasSection?.subtitulo || "Cada sesión es un viaje personalizado hacia tu centro. En cabina individual, climatizada y con acompañamiento integral por Pepi."}
                </p>
              </div>

              {/* Desglose temático en 2 Columnas con Fotografías */}
              {!hayServiciosWeb && (
              <div className="max-w-2xl mx-auto mb-10 p-8 rounded-3xl bg-[#f1faea] border border-[#d3ebcf] text-center">
                <p className="font-serif text-xl font-semibold text-[#1b261f]">Próximamente</p>
                <p className="mt-2 text-sm text-gray-600">De momento no hay terapias disponibles. Si quieres información, escríbenos por WhatsApp.</p>
              </div>
            )}
            {hayServiciosWeb && (
              <div className={`grid grid-cols-1 ${terapiasHolisticas.length > 0 && cuidadosManuales.length > 0 ? "md:grid-cols-2" : "max-w-2xl mx-auto"} gap-8 mb-10`}>
                {/* Columna 1: Sanación Energética & Reiki (Terapias) */}
                {terapiasHolisticas.length > 0 && (
                <div className="p-6 sm:p-8 rounded-3xl bg-[#f1faea] border border-[#d3ebcf] shadow-sm flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-3 mb-6 pb-4 border-b border-[#d3ebcf]">
                      <span className="w-10 h-10 rounded-2xl bg-[#e3f5e0] text-[#2f9a3b] flex items-center justify-center text-xl font-bold">
                        {terapiasSection?.contenido?.columnaTerapiasIcono || terapiasSection?.contenido?.col1Icono || "✨"}
                      </span>
                      <div>
                        <h3 className="font-serif font-bold text-lg text-[#123828]">
                          {terapiasSection?.contenido?.columnaTerapiasTitulo || terapiasSection?.contenido?.col1Titulo || "Canalización Energética & Reiki"}
                        </h3>
                        <p className="text-[11px] text-gray-500">
                          {terapiasSection?.contenido?.columnaTerapiasSubtitulo || terapiasSection?.contenido?.col1Subtitulo || "Restablece el flujo bioenergético natural"}
                        </p>
                      </div>
                    </div>

                  <div className="space-y-5">
                    {terapiasHolisticas.map((terapia) => (
                      <div
                        key={terapia.id}
                        className="flex items-center gap-4 pb-5 border-b border-[#d3ebcf]/60 last:border-b-0 last:pb-0 group"
                      >
                        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden shrink-0 shadow-sm border border-white relative bg-[#d3ebcf]">
                          <Image
                            src={terapia.imageUrl || DEFAULT_FALLBACK_IMG}
                            alt={terapia.name}
                            fill
                            sizes="96px"
                            className="object-cover group-hover:scale-105 transition-transform duration-300"
                            unoptimized={terapia.imageUrl?.startsWith("data:")}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-serif font-bold text-sm text-gray-900">
                              {terapia.name}
                            </h4>
                            {getServiceDuration(terapia) && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                                {getServiceDuration(terapia)}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 mt-1 line-clamp-2 leading-relaxed">
                            {terapia.shortDescription}
                          </p>
                          <div className="flex items-center justify-between gap-2 mt-2">
                            <span className="font-serif font-bold text-base text-[#2f9a3b]">
                              {euros(terapia.price)}
                            </span>
                            <button
                              onClick={() => handleWhatsAppBooking(terapia.name)}
                              className="px-3.5 py-1.5 bg-[#2f9a3b] hover:bg-[#1b4a37] text-white rounded-xl font-bold text-[11px] shadow-2xs transition cursor-pointer flex items-center gap-1.5"
                            >
                              <MessageCircle className="w-3.5 h-3.5 text-[#7fd6c2]" />
                              <span>{terapiasSection?.contenido?.botonReservaTexto || "Reservar Cita"}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
                )}

              {/* Columna 2: Terapias Manuales & Cuidados (Cuidados) */}
              {cuidadosManuales.length > 0 && (
              <div className="p-6 sm:p-8 rounded-3xl bg-[#f1faea] border border-[#d3ebcf] shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-3 mb-6 pb-4 border-b border-[#d3ebcf]">
                    <span className="w-10 h-10 rounded-2xl bg-[#e3f5e0] text-[#2f9a3b] flex items-center justify-center text-xl font-bold">
                      {terapiasSection?.contenido?.columnaCuidadosIcono || terapiasSection?.contenido?.col2Icono || "🌿"}
                    </span>
                    <div>
                      <h3 className="font-serif font-bold text-lg text-[#123828]">
                        {terapiasSection?.contenido?.columnaCuidadosTitulo || terapiasSection?.contenido?.col2Titulo || "Terapias Manuales & Cuidados"}
                      </h3>
                      <p className="text-[11px] text-gray-500">
                        {terapiasSection?.contenido?.columnaCuidadosSubtitulo || terapiasSection?.contenido?.col2Subtitulo || "Cuerpo físico, musculatura y relajación"}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-5">
                    {cuidadosManuales.map((cuidado) => (
                      <div
                        key={cuidado.id}
                        className="flex items-center gap-4 pb-5 border-b border-[#d3ebcf]/60 last:border-b-0 last:pb-0 group"
                      >
                        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden shrink-0 shadow-sm border border-white relative bg-[#d3ebcf]">
                          <Image
                            src={cuidado.imageUrl || DEFAULT_FALLBACK_IMG}
                            alt={cuidado.name}
                            fill
                            sizes="96px"
                            className="object-cover group-hover:scale-105 transition-transform duration-300"
                            unoptimized={cuidado.imageUrl?.startsWith("data:")}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-serif font-bold text-sm text-gray-900">
                              {cuidado.name}
                            </h4>
                            {getServiceDuration(cuidado) && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                                {getServiceDuration(cuidado)}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 mt-1 line-clamp-2 leading-relaxed">
                            {cuidado.shortDescription}
                          </p>
                          <div className="flex items-center justify-between gap-2 mt-2">
                            <span className="font-serif font-bold text-base text-[#2f9a3b]">
                              {euros(cuidado.price)}
                            </span>
                            <button
                              onClick={() => handleWhatsAppBooking(cuidado.name)}
                              className="px-3.5 py-1.5 bg-[#2f9a3b] hover:bg-[#1b4a37] text-white rounded-xl font-bold text-[11px] shadow-2xs transition cursor-pointer flex items-center gap-1.5"
                            >
                              <MessageCircle className="w-3.5 h-3.5 text-[#7fd6c2]" />
                              <span>{terapiasSection?.contenido?.botonReservaTexto || "Reservar Cita"}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              )}
            </div>
              )}

            {/* ================= SECCIÓN 6: EXPERIENCIA ESTRELLA BANNER ================= */}
            {activeExperienciaEstrella.activo !== false && (
            <div className="rounded-3xl bg-[#16402f] text-white shadow-xl overflow-hidden relative border border-[#2f9a3b]">
              <div className="absolute inset-0 opacity-20 pointer-events-none">
                <Image
                  src={activeExperienciaEstrella.imagenFondoUrl || DEFAULT_FALLBACK_IMG}
                  alt={activeExperienciaEstrella.titulo}
                  fill
                  className="object-cover"
                />
              </div>
              <div className="relative z-10 p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="max-w-xl text-center md:text-left">
                  <span className="px-3.5 py-1 rounded-full bg-[#7fd6c2] text-[#16402f] text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5">
                    <span>{terapiasSection?.contenido?.estrellaIcono || terapiasSection?.contenido?.estrellaBadgeIcono || activeExperienciaEstrella.badgeIcono || activeExperienciaEstrella.icono || "★"}</span>
                    <span>{activeExperienciaEstrella.badge || "Nuestra Experiencia Estrella"}</span>
                  </span>
                  <h3 className="font-serif text-2xl sm:text-3xl font-bold mt-3 text-white">
                    {activeExperienciaEstrella.titulo}
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-200 mt-2 leading-relaxed">
                    {activeExperienciaEstrella.descripcion}
                  </p>
                </div>
                <div className="text-center md:text-right shrink-0">
                  <div className="text-[11px] text-gray-300 mb-0.5">Precio de la sesión</div>
                  <span className="font-serif font-bold text-3xl sm:text-4xl text-[#7fd6c2]">
                    {euros(activeExperienciaEstrella.precio)}
                  </span>
                  <button
                    onClick={() => handleWhatsAppBooking(activeExperienciaEstrella.titulo)}
                    className="block mt-3 px-7 py-3.5 bg-[#7fd6c2] hover:bg-white text-[#133a2a] rounded-2xl font-bold text-xs shadow-lg transition hover:scale-105 cursor-pointer flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4 text-[#133a2a]" />
                    <span>{activeExperienciaEstrella.botonTexto || "Reservar Experiencia"}</span>
                  </button>
                </div>
              </div>
            </div>
            )}
          </div>
        </section>
        )}

        {/* ================= SECCIÓN 7: EL ESPACIO BLANCO NEGRO (SOBRE MÍ) ================= */}
        {aboutSection?.activo !== false && (
          <section id="sobre-mi" className="py-16 bg-[#f1faea] border-b border-[#d3ebcf]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                <div className="lg:col-span-5 aspect-4/3 rounded-3xl overflow-hidden shadow-lg border-2 border-[#d3ebcf] relative bg-gray-100">
                  <Image
                    src={fotoSobreMi}
                    alt={aboutSection?.titulo || `Espacio Blanco Negro en Boiro`}
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="lg:col-span-7 space-y-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#2f9a3b] bg-[#e3f5e0] px-3 py-1 rounded-full">
                    {aboutSection?.contenido?.badge || "El Espacio Blanco Negro"}
                  </span>
                  {/* Texto fijo pedido por la tienda (no se edita desde el TPV). */}
                  <h2 className="font-serif text-3xl font-bold text-[#1b261f]">Sobre mí</h2>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    ¡Hola! Soy Josefa Clemente (Pepi). Como quiromasajista titulada por la Escuela Europea Parasanitaria (ESPS) y Maestra de Reiki formada por la Federación Española de Reiki, acompaño a las personas a encontrar momentos de calma y bienestar en su día a día.
                  </p>
                  <div className="pt-3 flex flex-wrap gap-4">
                    <button
                      onClick={() => handleWhatsAppBooking(`Cita general con ${aboutSection?.contenido?.nombreTerapeuta || "Pepi"}`)}
                      className="px-6 py-3 rounded-full bg-[#2f9a3b] text-white text-xs font-bold hover:bg-[#2c4036] shadow transition cursor-pointer flex items-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-[#7fd6c2]" />
                      <span>{aboutSection?.contenido?.botonCitaTexto || `Pedir cita con ${aboutSection?.contenido?.nombreTerapeuta || "Pepi"}`}</span>
                    </button>
                    <a
                      href={mapaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-6 py-3 rounded-full border border-gray-300 text-gray-700 text-xs font-bold hover:bg-gray-50 transition"
                    >
                      {aboutSection?.contenido?.botonUbicacionTexto || `Ver ubicación en ${aboutSection?.contenido?.localizacion || "Boiro"}`}
                    </a>
                    <Link
                      href="/sobre-mi"
                      className="px-6 py-3 rounded-full border border-[#2f9a3b] text-[#2f9a3b] text-xs font-bold hover:bg-[#e3f5e0] transition"
                    >
                      Conoce a {aboutSection?.contenido?.nombreTerapeuta || "Pepi"}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ================= SECCIÓN 7B: DÓNDE ENCONTRARME (DATOS Y FACHADA) ================= */}
        <section id="la-tienda" className="py-16 border-b border-[#d3ebcf]">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="font-serif text-3xl font-bold text-[#1b261f]">Dónde encontrarme</h2>
            <ul className="mt-4 space-y-1.5 text-sm sm:text-base text-gray-700">
              {config.address && (
                <li><strong>Dirección:</strong> {[config.address, config.city].filter(Boolean).join(", ")}</li>
              )}
              {config.schedule && <li><strong>Horario:</strong> {config.schedule}</li>}
              {config.phone && (
                <li><strong>Teléfono:</strong> <a href={`tel:${config.phone.replace(/\s+/g, "")}`} className="hover:underline">{config.phoneDisplay || config.phone}</a></li>
              )}
              {config.email && (
                <li><strong>Email:</strong> <a href={`mailto:${config.email}`} className="hover:underline">{config.email}</a></li>
              )}
            </ul>
            <div className="mt-6 aspect-4/3 rounded-3xl overflow-hidden shadow-lg border-2 border-[#d3ebcf] relative bg-gray-100">
              <Image
                src="/sobre-mi/fachada-blanco-y-negro.jpg"
                alt={`Fachada de la tienda ${config.name} en ${config.city || "Boiro"}`}
                fill
                sizes="(max-width: 896px) 100vw, 896px"
                className="object-cover"
              />
            </div>
            <div className="pt-6 flex flex-wrap gap-4">
              {mapaUrl && (
                <a
                  href={mapaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-6 py-3 rounded-full bg-[#2f9a3b] text-white text-xs font-bold hover:bg-[#2c4036] shadow transition"
                >
                  Cómo llegar
                </a>
              )}
              <Link
                href="/sobre-mi"
                className="px-6 py-3 rounded-full border border-[#2f9a3b] text-[#2f9a3b] text-xs font-bold hover:bg-[#e3f5e0] transition"
              >
                Sobre mí
              </Link>
            </div>
          </div>
        </section>

        {/* ================= SECCIÓN 8: FAQ Y MÉTODOS DE PAGO ================= */}
        {faqSection?.activo !== false && (
          <section id="faq" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="bg-white rounded-3xl border border-[#d3ebcf] overflow-hidden shadow-2xs">
              <button
                onClick={() => setIsFaqOpen(!isFaqOpen)}
                className="w-full p-6 sm:p-7 flex items-center justify-between text-left hover:bg-[#f1faea] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#eff9e6] text-[#2f9a3b] flex items-center justify-center text-xl">
                    {faqSection?.contenido?.icono || faqSection?.contenido?.faqIcono ? (
                      <span>{faqSection?.contenido?.icono || faqSection?.contenido?.faqIcono}</span>
                    ) : (
                      <HelpCircle className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-serif text-base sm:text-lg font-semibold text-[#212924]">
                      {faqSection?.contenido?.tituloAcordeon || faqSection?.titulo || "¿Cómo funciona el pedido, recogida en Boiro y pago?"}
                    </h3>
                    <p className="text-xs text-[#6e7d73]">
                      {faqSection?.contenido?.subtituloAcordeon || faqSection?.subtitulo || "Pulsa para ver los pasos sencillos y transparentes de compra."}
                    </p>
                  </div>
                </div>

                <div className="p-2 rounded-xl bg-[#f7fbef] text-[#2f9a3b] border border-[#d3ebcf]">
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-300 ${
                      isFaqOpen ? "rotate-180" : ""
                    }`}
                  />
                </div>
              </button>

              {isFaqOpen && (
                <div className="p-6 sm:p-8 pt-0 border-t border-[#eff9e6] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
                  {(faqSection?.contenido?.pasos && faqSection.contenido.pasos.length > 0
                    ? faqSection.contenido.pasos
                    : [
                        {
                          numero: "1",
                          titulo: "Elige tus artículos",
                          descripcion: "Añade a tu cesta los aceites botánicos, minerales o saquitos que desees.",
                        },
                        {
                          numero: "2",
                          titulo: "Recogida o Envío",
                          descripcion: "Elige recogida gratis en tienda (Boiro) o envío a domicilio indicando tus datos de contacto.",
                        },
                        {
                          numero: "3",
                          titulo: "Código Oficial",
                          descripcion: "Tu pedido se registra al instante en nuestra base de datos y obtienes tu número oficial (ej. #BYN-8421).",
                        },
                        {
                          numero: "4",
                          titulo: "Pago",
                          descripcion: "Abónalo en efectivo o con tarjeta al retirar tu paquete en Boiro. Si es envío, te llamamos para acordar el pago.",
                        },
                      ]
                  ).map((paso: any, idx: number) => (
                    <div key={idx} className="p-4 rounded-2xl bg-[#f7fbef] border border-[#d3ebcf] space-y-2">
                      <div className="w-7 h-7 rounded-lg bg-[#2f9a3b] text-[#7fd6c2] font-serif font-bold text-xs flex items-center justify-center">
                        {paso.icono || paso.numero || idx + 1}
                      </div>
                      <h4 className="font-serif font-semibold text-xs text-[#212924]">
                        {paso.titulo}
                      </h4>
                      <p className="text-xs text-[#55645a] leading-relaxed">
                        {paso.desc || paso.descripcion}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* ================= SECCIONES ADICIONALES PERSONALIZADAS ================= */}
        {extraSections.map((sec) => (
          <section key={sec.id || sec.idSeccion} id={sec.idSeccion || sec.id} className="py-12 md:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {sec.tipoPlantilla === 'texto_foto' && (
              <div className="bg-white rounded-3xl p-8 sm:p-12 border border-[#d3ebcf] shadow-2xs grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                {sec.contenido?.imagenUrl && (
                  <div className="md:col-span-5 aspect-4/3 rounded-2xl overflow-hidden relative shadow-sm">
                    <Image src={sec.contenido.imagenUrl} alt={sec.titulo} fill className="object-cover" />
                  </div>
                )}
                <div className={sec.contenido?.imagenUrl ? 'md:col-span-7 space-y-4' : 'md:col-span-12 space-y-4 text-center'}>
                  {sec.contenido?.badge && (
                    <span className="text-xs font-bold uppercase tracking-wider text-[#2f9a3b] bg-[#e3f5e0] px-3.5 py-1.5 rounded-full inline-block">
                      {sec.contenido.badge}
                    </span>
                  )}
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#103324]">{sec.titulo}</h2>
                  <p className="text-sm text-[#5f7467] leading-relaxed whitespace-pre-line">{sec.contenido?.texto || sec.subtitulo}</p>
                  {sec.contenido?.botonTexto && !enlaceOculto(data.sections, sec.contenido.botonLink || '#tienda') && (
                    <a
                      href={sec.contenido.botonLink || '#tienda'}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#2f9a3b] text-white text-xs font-bold hover:bg-[#1f6b29] shadow-md transition"
                    >
                      <span>{sec.contenido.botonTexto}</span>
                    </a>
                  )}
                </div>
              </div>
            )}

            {sec.tipoPlantilla === 'tarjetas' && (
              <div className="space-y-8">
                <div className="text-center max-w-3xl mx-auto space-y-2">
                  {sec.contenido?.badge && (
                    <span className="text-xs font-bold uppercase tracking-wider text-[#2f9a3b] bg-[#e3f5e0] px-3.5 py-1.5 rounded-full inline-block">
                      {sec.contenido.badge}
                    </span>
                  )}
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#103324]">{sec.titulo}</h2>
                  {sec.subtitulo && <p className="text-xs sm:text-sm text-[#5f7467]">{sec.subtitulo}</p>}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {(sec.contenido?.tarjetas || []).map((t: any, tidx: number) => (
                    <div key={tidx} className="bg-white rounded-2xl p-6 border border-[#d3ebcf] shadow-2xs space-y-3">
                      {t.icono && <span className="text-2xl block">{t.icono}</span>}
                      <h4 className="font-serif font-bold text-base text-[#103324]">{t.titulo}</h4>
                      <p className="text-xs text-[#6e7d73] leading-relaxed">{t.desc || t.descripcion}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {sec.tipoPlantilla === 'banner' && (
              <div className="rounded-3xl bg-[#16402f] text-white p-8 sm:p-12 shadow-xl relative overflow-hidden text-center space-y-4">
                {sec.contenido?.badge && (
                  <span className="px-3.5 py-1 rounded-full bg-[#7fd6c2] text-[#16402f] text-[10px] font-black uppercase tracking-wider inline-block">
                    {sec.contenido.badge}
                  </span>
                )}
                <h2 className="font-serif text-2xl sm:text-4xl font-bold text-white max-w-3xl mx-auto">{sec.titulo}</h2>
                <p className="text-sm text-gray-200 max-w-2xl mx-auto leading-relaxed">{sec.contenido?.texto || sec.subtitulo}</p>
                {sec.contenido?.botonTexto && (
                  <a
                    href={sec.contenido.botonLink || '#contacto'}
                    className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#7fd6c2] text-[#133a2a] text-xs font-bold hover:bg-white shadow-lg transition"
                  >
                    <span>{sec.contenido.botonTexto}</span>
                  </a>
                )}
              </div>
            )}

            {!['texto_foto', 'tarjetas', 'banner'].includes(sec.tipoPlantilla) && (
              <div className="bg-white rounded-3xl p-8 border border-[#d3ebcf] shadow-2xs space-y-3 text-center">
                <h3 className="font-serif text-2xl font-bold text-[#103324]">{sec.titulo}</h3>
                <p className="text-sm text-gray-600 max-w-2xl mx-auto leading-relaxed">{sec.contenido?.texto || sec.subtitulo}</p>
              </div>
            )}
          </section>
        ))}
      </main>

      {/* 9. FOOTER OFICIAL */}
      <Footer config={config} section={footerSection} sections={data.sections} />

      {/* ================= 10. MODAL DE PRODUCTO / TERAPIA GRANDE Y RESPONSIVE ================= */}
      {selectedProduct && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 md:p-6 overflow-y-auto animate-fadeIn"
          onClick={() => setSelectedProduct(null)}
        >
          <div
            className="relative bg-white rounded-3xl w-[96vw] max-w-5xl h-[92vh] sm:h-[88vh] md:h-[min(86vh,700px)] max-h-[900px] overflow-hidden shadow-2xl border border-[#d3ebcf] flex flex-col md:flex-row my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Botón Cerrar */}
            <button
              type="button"
              onClick={() => setSelectedProduct(null)}
              className="absolute top-3 right-3 sm:top-4 sm:right-4 z-30 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-gray-800 flex items-center justify-center font-bold shadow-lg border border-gray-200 text-lg transition-transform hover:scale-105 cursor-pointer"
              title="Cerrar (Esc)"
            >
              <X className="w-5 h-5" />
            </button>

            {fotoAmpliadaAbierta && activeProductImages.length > 0 && (
              <FotoAmpliada
                imagenes={activeProductImages}
                indiceInicial={Math.min(currentImgIndex, activeProductImages.length - 1)}
                alt={selectedProduct.name}
                onClose={(i) => {
                  setCurrentImgIndex(i);
                  setFotoAmpliadaAbierta(false);
                }}
              />
            )}

            {/* COLUMNA IZQUIERDA: Galería y Carrusel de Fotos */}
            <div className="md:w-1/2 h-[40vh] sm:h-[45vh] md:h-full bg-[#eff9e6]/60 p-4 sm:p-6 md:p-8 flex flex-col items-center justify-between border-b md:border-b-0 md:border-r border-[#d3ebcf] select-none shrink-0 overflow-hidden">
              <div
                className="relative w-full flex-1 max-h-[360px] md:max-h-none rounded-2xl overflow-hidden bg-white shadow-xs flex items-center justify-center group cursor-zoom-in"
                onMouseEnter={() => setIsCarouselPaused(true)}
                onMouseLeave={() => setIsCarouselPaused(false)}
                onClick={() => activeProductImages.length > 0 && setFotoAmpliadaAbierta(true)}
                title="Ver la foto en grande"
              >
                {activeProductImages[currentImgIndex] ? (
                  <Image
                    src={activeProductImages[currentImgIndex]}
                    alt={selectedProduct.name}
                    fill
                    sizes="(max-width: 768px) 100vw, 550px"
                    className="object-contain p-3 transition-all duration-500"
                    priority
                    unoptimized={activeProductImages[currentImgIndex]?.startsWith("data:")}
                    onError={() => {
                      const key = `${selectedProduct.id}-modal-${currentImgIndex}`;
                      setFailedImages((prev) => ({ ...prev, [key]: true }));
                    }}
                  />
                ) : null}

                {/* Flechas de navegación */}
                {activeProductImages.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCurrentImgIndex(
                        (prev) =>
                          (prev - 1 + activeProductImages.length) % activeProductImages.length
                      );
                    }}
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/85 hover:bg-white text-[#212924] shadow-md flex items-center justify-center cursor-pointer transition opacity-80 group-hover:opacity-100 hover:scale-105"
                    title="Foto anterior"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                )}

                {activeProductImages.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCurrentImgIndex((prev) => (prev + 1) % activeProductImages.length);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/85 hover:bg-white text-[#212924] shadow-md flex items-center justify-center cursor-pointer transition opacity-80 group-hover:opacity-100 hover:scale-105"
                    title="Foto siguiente"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                )}

                {/* Lupa: ver la foto en grande */}
                {activeProductImages.length > 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setFotoAmpliadaAbierta(true);
                    }}
                    className="absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 pl-2.5 pr-3 h-9 rounded-full bg-white/90 hover:bg-white text-[#212924] text-xs font-semibold shadow-md border border-gray-200 cursor-pointer transition hover:scale-105"
                    title="Ver la foto en grande"
                    aria-label="Ver la foto en grande"
                  >
                    <Maximize2 className="w-4 h-4 text-[#2f9a3b]" />
                    <span>Ampliar</span>
                  </button>
                )}

                {/* Indicador de foto actual */}
                {activeProductImages.length > 1 && (
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur-xs text-white text-[11px] font-mono px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
                    <span>
                      {currentImgIndex + 1} / {activeProductImages.length}
                    </span>
                    {!isCarouselPaused && (
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"
                        title="Auto-avance activo (3s)"
                      />
                    )}
                  </div>
                )}
              </div>

              {/* Tira de Miniaturas */}
              {activeProductImages.length > 1 && (
                <div className="w-full mt-3 flex items-center justify-center gap-2 overflow-x-auto py-1">
                  {activeProductImages.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setCurrentImgIndex(idx)}
                      className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden border-2 transition-all cursor-pointer flex-shrink-0 bg-white ${
                        currentImgIndex === idx
                          ? "border-[#2f9a3b] shadow-md scale-105 ring-2 ring-[#2f9a3b]/30"
                          : "border-transparent opacity-60 hover:opacity-100"
                      }`}
                    >
                      <Image
                        src={img}
                        alt={`Miniatura ${idx + 1}`}
                        fill
                        sizes="60px"
                        className="object-cover"
                        unoptimized={img?.startsWith("data:")}
                        onError={() => {
                          const key = `${selectedProduct.id}-modal-${idx}`;
                          setFailedImages((prev) => ({ ...prev, [key]: true }));
                        }}
                      />
                    </button>
                  ))}
                </div>
              )}

              {activeProductImages.length > 1 && (
                <p className="text-[10px] text-[#718276] mt-2 text-center">
                  Toca la foto para verla en grande • Cambia sola cada 3s
                </p>
              )}
            </div>

            {/* COLUMNA DERECHA: Información y Acciones */}
            <div className="p-5 sm:p-7 md:p-9 md:w-1/2 flex flex-col justify-between overflow-y-auto flex-1 bg-gradient-to-b from-white to-[#f1faea]">
              <div className="space-y-4">
                {/* Badges de Categoría y Stock */}
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-3 py-1 rounded-full bg-[#eff9e6] text-[#2f9a3b] text-xs font-semibold">
                    {(selectedProduct.familiaNombre && !selectedProduct.familiaNombre.toLowerCase().includes("sin asignaci")) ? selectedProduct.familiaNombre : (selectedProduct.categoryLabel && !selectedProduct.categoryLabel.toLowerCase().includes("sin asignaci")) ? selectedProduct.categoryLabel : "Bienestar"}
                  </span>

                  {selectedProduct.badge && (
                    <span className="px-3 py-1 rounded-full bg-[#2f9a3b] text-[#7fd6c2] text-xs font-bold shadow-xs">
                      {selectedProduct.badge}
                    </span>
                  )}

                  {selectedProduct.inStock || selectedProduct.esServicio ? (
                    // Sin enseñar cuántas quedan: 1 o 2 unidades = "Últimas unidades"; si no, "Disponible".
                    !selectedProduct.esServicio && Number(selectedProduct.stockActual) > 0 && Number(selectedProduct.stockActual) < 3 ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Últimas unidades
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {selectedProduct.esServicio ? "Citas Disponibles" : "Disponible"}
                      </span>
                    )
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                      Agotado
                    </span>
                  )}
                </div>

                {/* Título del Producto */}
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#212924] leading-tight">
                  {selectedProduct.name}
                </h2>

                {/* Precio */}
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl font-serif font-bold text-[#2f9a3b]">
                    {euros(selectedProduct.price)}
                  </span>
                  {selectedProduct.originalPrice &&
                    selectedProduct.originalPrice > selectedProduct.price && (
                      <span className="text-base text-gray-400 line-through">
                        {euros(selectedProduct.originalPrice)}
                      </span>
                    )}
                  <span className="text-xs text-[#718276]">
                    {selectedProduct.esServicio ? "Por sesión presencial" : "IVA incluido"}
                  </span>
                </div>

                {/* Reservar (mientras no hay compra online) y compartir */}
                {!selectedProduct.esServicio && !PURCHASES_ENABLED && config.whatsapp && (
                  <a
                    href={`https://wa.me/${config.whatsapp}?text=${encodeURIComponent(
                      `Hola Pepi, me gustaría reservar «${selectedProduct.name}» (${euros(selectedProduct.price)}) para recogerlo en la tienda.${urlProducto(selectedProduct) ? `\n${urlProducto(selectedProduct)}` : ""}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`w-full py-3.5 rounded-2xl font-semibold text-sm shadow-md transition-all flex items-center justify-center gap-2 ${
                      selectedProduct.inStock ? "bg-[#25D366] hover:bg-[#1ebe5b] text-white" : "bg-white border border-[#cdeccb] text-[#237a2d] hover:bg-[#eefaec]"
                    }`}
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{selectedProduct.inStock ? "Reservar por WhatsApp" : "Preguntar cuándo vuelve"}</span>
                  </a>
                )}
                {urlProducto(selectedProduct) && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <BotonCompartir url={urlProducto(selectedProduct)} titulo={selectedProduct.name} />
                    <a
                      href={urlProducto(selectedProduct).replace(SITE_URL, "")}
                      className="text-xs font-semibold text-[#2f9a3b] hover:underline"
                    >
                      Abrir página del producto
                    </a>
                  </div>
                )}

                {/* Descripción Corta */}
                {selectedProduct.shortDescription && (
                  <p className="text-xs sm:text-sm text-[#4a584f] leading-relaxed whitespace-pre-line">
                    {selectedProduct.shortDescription}
                  </p>
                )}

                {/* Descripción Completa */}
                {selectedProduct.fullDescription &&
                  selectedProduct.fullDescription.trim() !== selectedProduct.shortDescription?.trim() && (
                    <p className="text-xs text-[#6e7d73] leading-relaxed whitespace-pre-line border-t border-[#eff9e6] pt-3">
                      {selectedProduct.fullDescription}
                    </p>
                  )}

                {/* Beneficios & Propiedades */}
                {selectedProduct.benefits && selectedProduct.benefits.length > 0 && (
                  <div className="space-y-1.5 pt-2">
                    <span className="text-xs font-bold text-[#212924] uppercase tracking-wider block">
                      Propiedades & Beneficios:
                    </span>
                    {selectedProduct.benefits.map((benefit, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-[#4a584f]">
                        <Sparkles className="w-3.5 h-3.5 text-[#7fd6c2] flex-shrink-0 mt-0.5" />
                        <span>{benefit}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Cajas de detalles prácticos y energéticos */}
                {(() => {
                  // Si el producto tiene definido camposFichaWeb (es un array), respetamos estrictamente su configuración (incluso si todos están inactivos/desmarcados)
                  const camposAMostrar: Array<{ id: string; etiqueta: string; valor: string; icono?: string }> = Array.isArray(selectedProduct.camposFichaWeb)
                    ? selectedProduct.camposFichaWeb
                        .filter((c) => c && c.activo !== false && (c.valor || '').trim() !== '' && !hablaDeEnvio(`${c.etiqueta} ${c.valor}`))
                        .map(c => ({ id: c.id, etiqueta: (c.etiqueta || '').trim() || 'Detalle', valor: c.valor.trim(), icono: c.icono }))
                    : [
                        ...(selectedProduct.presentacionTexto?.trim() && !hablaDeEnvio(selectedProduct.presentacionTexto) ? [{ id: 'pres', etiqueta: 'Presentación', valor: selectedProduct.presentacionTexto.trim(), icono: '✨' }] : []),
                        ...(selectedProduct.entregaUbicacionTexto?.trim() && !hablaDeEnvio(selectedProduct.entregaUbicacionTexto) ? [{ id: 'ent', etiqueta: 'Entrega / Ubicación', valor: selectedProduct.entregaUbicacionTexto.trim(), icono: '🏪' }] : []),
                      ];

                  // Compromiso Blanco Negro: SOLO si compromisoActivo no es false
                  const showCompromiso = selectedProduct.compromisoActivo !== false;
                  const compromisoEtiqueta = (selectedProduct.compromisoEtiqueta || '').trim() || 'Compromiso Blanco Negro';
                  const defaultCompromiso = 'Piezas auténticas seleccionadas y armonizadas con respeto hacia la naturaleza en nuestro centro de Boiro.';
                  const textoCompromiso = (selectedProduct.compromisoTexto || '').trim() || defaultCompromiso;

                  return (
                    <>
                      {/* Cómo se recoge (datos de Ajustes del TPV) */}
                      {!selectedProduct.esServicio && (
                        <ul className="space-y-2 text-xs text-[#3b4740]">
                          <li className="flex items-start gap-2.5">
                            <Store className="w-4 h-4 text-[#2f9a3b] shrink-0 mt-0.5" />
                            <span>
                              <strong>Recogida en la tienda</strong>
                              {config.address ? <>: {[config.address, config.city].filter(Boolean).join(", ")}</> : null}
                              {config.schedule ? <span className="block text-[#6e7d73]">{config.schedule}</span> : null}
                            </span>
                          </li>
                          <li className="flex items-start gap-2.5">
                            <CheckCircle2 className="w-4 h-4 text-[#2f9a3b] shrink-0 mt-0.5" />
                            <span>Te la guardamos 7 días y pagas al recogerla. <a href="/condiciones" target="_blank" className="underline hover:text-[#2f9a3b]">Condiciones</a></span>
                          </li>
                        </ul>
                      )}

                      {camposAMostrar.length > 0 && (
                        <div className={`grid gap-2.5 pt-2 text-xs text-gray-700 ${camposAMostrar.length > 1 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
                          {camposAMostrar.map((campo, idx) => (
                            <div key={campo.id || idx} className="p-3 bg-white rounded-2xl border border-[#d3ebcf] shadow-2xs">
                              <p className="font-bold text-[#2f9a3b] flex items-center gap-1.5 mb-0.5">
                                {campo.icono ? (
                                  <span className="text-sm shrink-0 leading-none">{campo.icono}</span>
                                ) : idx % 2 === 0 ? (
                                  <Sparkles className="w-3.5 h-3.5 text-[#1fa5bd]" />
                                ) : (
                                  <Store className="w-3.5 h-3.5 text-[#2f9a3b]" />
                                )}
                                <span>{campo.etiqueta}</span>
                              </p>
                              <p className="text-gray-600 text-[11px] whitespace-pre-line leading-relaxed">
                                {campo.valor}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Sello de confianza */}
                      {showCompromiso && Boolean(textoCompromiso) && (
                        <div className="p-3.5 bg-[#eefaec] rounded-2xl border border-[#cdeccb] flex items-center gap-3 text-xs text-[#1b4a37]">
                          <span className="text-lg">{selectedProduct.compromisoIcono || '🌿'}</span>
                          <p className="text-[11px] leading-tight whitespace-pre-line">
                            <strong>{compromisoEtiqueta}:</strong> {textoCompromiso}
                          </p>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>

              {/* Acciones de Compra / Reserva (con la compra online cerrada, la reserva va arriba) */}
              {(selectedProduct.esServicio || PURCHASES_ENABLED) && (
              <div className="pt-4 border-t border-[#d3ebcf] space-y-2 mt-4">
                {selectedProduct.esServicio ? (
                  <button
                    type="button"
                    onClick={() => {
                      const name = selectedProduct.name;
                      setSelectedProduct(null);
                      handleOpenBooking(name);
                    }}
                    className="w-full py-4 rounded-2xl bg-[#2f9a3b] hover:bg-[#237a2d] text-white font-semibold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Calendar className="w-4 h-4 text-[#7fd6c2]" />
                    <span>Reservar Cita Presencial</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-3">
                    {/* Selector de cantidad */}
                    <div className="flex items-center border border-[#c5e0c1] rounded-2xl bg-[#f1faea] p-1">
                      <button
                        type="button"
                        onClick={() => setModalQuantity((q) => Math.max(1, q - 1))}
                        className="w-8 h-8 rounded-xl bg-white hover:bg-gray-100 flex items-center justify-center text-gray-700 shadow-2xs cursor-pointer"
                        title="Menos"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-10 text-center font-bold text-sm text-[#212924]">
                        {modalQuantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => setModalQuantity((q) => q + 1)}
                        className="w-8 h-8 rounded-xl bg-white hover:bg-gray-100 flex items-center justify-center text-gray-700 shadow-2xs cursor-pointer"
                        title="Más"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Botón Añadir */}
                    <button
                      type="button"
                      onClick={handleModalAddToCart}
                      disabled={!selectedProduct.inStock}
                      className={`flex-1 py-3.5 rounded-2xl font-semibold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer ${
                        !selectedProduct.inStock
                          ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                          : modalJustAdded
                          ? "bg-[#25D366] text-white scale-102"
                          : "bg-[#2f9a3b] hover:bg-[#237a2d] text-white"
                      }`}
                    >
                      {modalJustAdded ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>¡Añadido a la cesta ({modalQuantity})!</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="w-4 h-4 text-[#7fd6c2]" />
                          <span>
                            Añadir a la cesta •{" "}
                            {euros((selectedProduct.price * modalQuantity))}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                {config.whatsapp && (
                  <p className="text-[11px] text-center text-gray-400 pt-1">
                    ¿Tienes dudas?{" "}
                    <a
                      href={`https://wa.me/${config.whatsapp}?text=${encodeURIComponent(
                        `Hola Pepi, tengo una duda sobre ${selectedProduct.name}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#2f9a3b] font-bold underline"
                    >
                      Habla con Pepi por WhatsApp
                    </a>
                  </p>
                )}
              </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal interactivo de reservas */}
      <BookingModal
        isOpen={isBookingOpen}
        onClose={() => {
          setIsBookingOpen(false);
          setBookingServiceName(undefined);
        }}
        config={config}
        therapies={therapies}
        preselectedService={bookingServiceName}
      />
    </div>
  );
};
