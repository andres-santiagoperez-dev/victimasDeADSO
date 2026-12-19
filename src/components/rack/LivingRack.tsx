"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, Heart, MessageCircle, Sparkles } from "lucide-react";
import { GarmentDetailModal } from "@/components/rack/GarmentDetailModal";
import { WORKSHOP_MAP } from "@/data/catalog";
import { buildGarmentInquiryUrl } from "@/lib/whatsapp";
import type { CraftId, Garment } from "@/types/domain";

interface LivingRackProps {
  garments: Garment[];
  activeFilter: CraftId | "all" | "ready";
  onFilterChange: (filter: CraftId | "all" | "ready") => void;
  favorites: Set<string>;
  onToggleFavorite: (garmentId: string) => void;
}

const CRAFT_FILTER_OPTIONS: ReadonlyArray<{ id: CraftId; label: string }> = [
  { id: "bordado", label: "Bordado y Deshilado" },
  { id: "medida", label: "A Medida" },
  { id: "lotes", label: "Por Lotes" },
  { id: "arreglos", label: "Arreglos" },
];

export function LivingRack({
  garments,
  activeFilter,
  onFilterChange,
  favorites,
  onToggleFavorite,
}: LivingRackProps) {
  const prefersReducedMotion = useReducedMotion();
  const [highlightedId, setHighlightedId] = useState<string | null>(
    () => garments[0]?.id ?? null,
  );
  const [selectedGarmentId, setSelectedGarmentId] = useState<string | null>(
    null,
  );

  const counts = useMemo(() => {
    const byCraft: Record<CraftId, number> = {
      bordado: 0,
      medida: 0,
      lotes: 0,
      arreglos: 0,
    };
    let readyCount = 0;

    for (const garment of garments) {
      byCraft[garment.craftId] += 1;
      if (garment.readyToShip) {
        readyCount += 1;
      }
    }

    return {
      all: garments.length,
      ready: readyCount,
      byCraft,
    };
  }, [garments]);

  const filteredGarments = useMemo(() => {
    if (activeFilter === "all") {
      return garments;
    }
    if (activeFilter === "ready") {
      return garments.filter((garment) => garment.readyToShip);
    }
    return garments.filter((garment) => garment.craftId === activeFilter);
  }, [garments, activeFilter]);

  const highlightedGarment =
    filteredGarments.find((garment) => garment.id === highlightedId) ??
    filteredGarments[0] ??
    null;

  const selectedGarment = selectedGarmentId
    ? garments.find((garment) => garment.id === selectedGarmentId) ?? null
    : null;

  const highlightedWorkshop = highlightedGarment
    ? WORKSHOP_MAP.get(highlightedGarment.workshopSlug)
    : undefined;

  const highlightedWhatsappUrl =
    highlightedGarment && highlightedWorkshop
      ? buildGarmentInquiryUrl(highlightedGarment, highlightedWorkshop)
      : null;

  const isHighlightedFavorite = highlightedGarment
    ? favorites.has(highlightedGarment.id)
    : false;

  const garmentCountLabel =
    filteredGarments.length === 1
      ? "1 PRENDA"
      : `${filteredGarments.length} PRENDAS`;

  return (
    <section
      id="perchero"
      aria-labelledby="living-rack-heading"
      className="overflow-hidden bg-gallery py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Centered Header */}
        <header className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold tracking-[0.22em] text-ink-muted uppercase">
            La vitrina viva
          </p>
          <h2
            id="living-rack-heading"
            className="mt-3 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl lg:text-[3.35rem]"
          >
            Cada prenda,{" "}
            <span className="bg-gradient-to-r from-gold via-[#A94A34] to-crimson bg-clip-text text-transparent">
              en el perchero.
            </span>
          </h2>
        </header>

        {/* Filter Pill Bar */}
        <div
          role="group"
          aria-label="Filtrar prendas del perchero"
          className="mt-8 flex flex-wrap justify-center gap-2.5"
        >
          <button
            type="button"
            onClick={() => onFilterChange("all")}
            aria-pressed={activeFilter === "all"}
            className={`cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              activeFilter === "all"
                ? "border-crimson bg-crimson text-white shadow-sm"
                : "border-border-warm bg-white text-ink hover:border-gold"
            }`}
          >
            Todas{" "}
            <span
              className={
                activeFilter === "all" ? "text-white/80" : "text-ink-muted"
              }
            >
              ({counts.all})
            </span>
          </button>

          {CRAFT_FILTER_OPTIONS.map((craftOption) => {
            const isActive = activeFilter === craftOption.id;
            const count = counts.byCraft[craftOption.id];
            return (
              <button
                key={craftOption.id}
                type="button"
                onClick={() => onFilterChange(craftOption.id)}
                aria-pressed={isActive}
                className={`cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  isActive
                    ? "border-crimson bg-crimson text-white shadow-sm"
                    : "border-border-warm bg-white text-ink hover:border-gold"
                }`}
              >
                {craftOption.label}{" "}
                <span className={isActive ? "text-white/80" : "text-ink-muted"}>
                  ({count})
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() =>
              onFilterChange(activeFilter === "ready" ? "all" : "ready")
            }
            aria-pressed={activeFilter === "ready"}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              activeFilter === "ready"
                ? "border-crimson bg-crimson text-white shadow-sm"
                : "border-border-warm bg-white text-ink hover:border-gold"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                activeFilter === "ready" ? "bg-white" : "bg-whatsapp"
              }`}
              aria-hidden="true"
            />
            Entrega inmediata{" "}
            <span
              className={
                activeFilter === "ready" ? "text-white/80" : "text-ink-muted"
              }
            >
              ({counts.ready})
            </span>
          </button>
        </div>

        {/* Centerpiece: The Chrome Clothing Rail */}
        <div className="mt-14 sm:mt-16">
          {/* Metallic Chrome Rod with polished end-caps */}
          <div className="relative mx-auto max-w-6xl px-3">
            {/* Left polished end-cap */}
            <span
              aria-hidden="true"
              className="absolute top-1/2 left-0 z-10 h-5 w-3.5 -translate-y-1/2 rounded-full border border-[#8E8A84] bg-gradient-to-b from-[#F5F4F1] via-[#C3BFB9] to-[#74706A] shadow-sm"
            />
            {/* Right polished end-cap */}
            <span
              aria-hidden="true"
              className="absolute top-1/2 right-0 z-10 h-5 w-3.5 -translate-y-1/2 rounded-full border border-[#8E8A84] bg-gradient-to-b from-[#F5F4F1] via-[#C3BFB9] to-[#74706A] shadow-sm"
            />
            {/* Chrome rod */}
            <div
              aria-hidden="true"
              className="relative h-2 w-full rounded-full bg-gradient-to-b from-[#ECEAE6] via-[#B8B4AE] to-[#7F7B75] shadow-md"
            >
              <div className="absolute inset-x-4 top-[1px] h-[1px] rounded-full bg-white/75" />
            </div>
          </div>

          {/* Hangers hung underneath the rod */}
          {filteredGarments.length > 0 ? (
            <div className="mx-auto flex max-w-6xl snap-x items-start justify-start gap-2 overflow-x-auto px-5 pt-1 pb-8 sm:gap-3 lg:justify-between">
              <AnimatePresence mode="popLayout">
                {filteredGarments.map((garment) => {
                  const isFeatured = highlightedGarment?.id === garment.id;
                  return (
                    <motion.button
                      key={garment.id}
                      layout={!prefersReducedMotion}
                      type="button"
                      onMouseEnter={() => setHighlightedId(garment.id)}
                      onFocus={() => setHighlightedId(garment.id)}
                      onClick={() => {
                        setHighlightedId(garment.id);
                        setSelectedGarmentId(garment.id);
                      }}
                      aria-label={`Ver detalle de ${garment.title}, ${garment.priceLabel}`}
                      initial={
                        prefersReducedMotion
                          ? { opacity: 1 }
                          : { opacity: 0, y: 12, scale: 0.94 }
                      }
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, scale: 0.9 }
                      }
                      transition={{
                        duration: prefersReducedMotion ? 0.01 : 0.25,
                      }}
                      className={`group relative flex w-32 shrink-0 snap-center cursor-pointer flex-col items-center rounded-2xl pt-0 pb-3 transition-all duration-300 focus-visible:outline-2 focus-visible:outline-crimson sm:w-36 lg:w-32 xl:w-36 ${
                        isFeatured
                          ? "z-10 mx-1 -translate-y-1 scale-110 opacity-100 sm:mx-2"
                          : "opacity-90 hover:opacity-100"
                      }`}
                    >
                      {garment.source === "telegram" ? (
                        <span className="absolute top-2 left-1/2 z-20 inline-flex -translate-x-1/2 items-center gap-1 rounded-full border border-gold/45 bg-white/95 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide whitespace-nowrap text-crimson shadow-xs">
                          <Sparkles
                            className="h-2.5 w-2.5 text-gold"
                            aria-hidden="true"
                          />
                          Nuevo · Telegram
                        </span>
                      ) : null}

                      <div className="relative flex h-48 w-full items-start justify-center sm:h-56 xl:h-64">
                        <img
                          src={garment.image}
                          alt={garment.title}
                          draggable={false}
                          className="h-full w-full object-contain object-top mix-blend-multiply select-none"
                        />
                      </div>
                    </motion.button>
                  );
                })}
              </AnimatePresence>
            </div>
          ) : (
            <div className="mx-auto my-12 max-w-md rounded-2xl border border-border-warm bg-linen px-6 py-8 text-center">
              <p className="text-sm font-medium text-ink">
                No hay prendas en esta categoría por ahora.
              </p>
              <button
                type="button"
                onClick={() => onFilterChange("all")}
                className="mt-4 cursor-pointer rounded-full bg-crimson px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-crimson-dark"
              >
                Ver todas las prendas
              </button>
            </div>
          )}
        </div>

        {/* Spotlight Info Bar */}
        {highlightedGarment && highlightedWorkshop ? (
          <div className="mx-auto mt-2 max-w-2xl text-center">
            <p className="text-xs font-bold tracking-[0.16em] text-ink uppercase sm:text-sm">
              {highlightedGarment.title}{" "}
              <span className="mx-1 text-ink-muted">·</span>{" "}
              <span className="text-gold">{highlightedGarment.priceLabel}</span>
            </p>

            <p className="mt-2 inline-flex flex-wrap items-center justify-center gap-1.5 text-sm text-ink-muted">
              <span className="inline-flex items-center gap-1 font-semibold text-ink">
                {highlightedWorkshop.name}
                {highlightedWorkshop.verified ? (
                  <CheckCircle2
                    className="h-4 w-4 text-whatsapp"
                    aria-label="Verificado"
                  />
                ) : null}
              </span>
              <span>·</span>
              <span>
                Barrio {highlightedWorkshop.neighborhood},{" "}
                {highlightedWorkshop.city}
              </span>
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {highlightedWhatsappUrl ? (
                <a
                  href={highlightedWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-whatsapp px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-whatsapp-hover sm:text-sm"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Cotizar por WhatsApp</span>
                </a>
              ) : null}

              <button
                type="button"
                onClick={() => setSelectedGarmentId(highlightedGarment.id)}
                className="cursor-pointer rounded-full border border-border-warm bg-white px-5 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-gold sm:text-sm"
              >
                Ver detalle
              </button>

              <Link
                href={`/talleres/${highlightedWorkshop.slug}`}
                className="rounded-full px-3 py-2.5 text-xs font-semibold text-ink-muted underline-offset-4 transition-colors hover:text-crimson hover:underline sm:text-sm"
              >
                Ver taller
              </Link>

              <button
                type="button"
                onClick={() => onToggleFavorite(highlightedGarment.id)}
                aria-pressed={isHighlightedFavorite}
                aria-label={
                  isHighlightedFavorite
                    ? `Quitar ${highlightedGarment.title} de guardados`
                    : `Guardar ${highlightedGarment.title}`
                }
                className={`inline-flex cursor-pointer items-center justify-center rounded-full border p-2.5 transition-colors ${
                  isHighlightedFavorite
                    ? "border-crimson bg-crimson/10 text-crimson"
                    : "border-border-warm bg-white text-ink-muted hover:border-gold hover:text-ink"
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${isHighlightedFavorite ? "fill-crimson text-crimson" : ""}`}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        ) : null}

        {/* Minimal Editorial Bottom Captions */}
        <div className="mt-14 flex flex-col items-center justify-between gap-2 border-t border-border-warm/70 pt-5 text-[11px] font-semibold tracking-[0.2em] text-ink-muted uppercase sm:flex-row">
          <span>EXPLORA LA VITRINA · {garmentCountLabel}</span>
          <span>TALLERES VERIFICADOS DE CARTAGO</span>
        </div>
      </div>

      <GarmentDetailModal
        garment={selectedGarment}
        garments={filteredGarments}
        isFavorite={
          selectedGarment ? favorites.has(selectedGarment.id) : false
        }
        onClose={() => setSelectedGarmentId(null)}
        onSelectGarment={(garmentId) => {
          setSelectedGarmentId(garmentId);
          setHighlightedId(garmentId);
        }}
        onToggleFavorite={onToggleFavorite}
      />
    </section>
  );
}
