"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
} from "lucide-react";
import { GarmentDetailModal } from "@/components/rack/GarmentDetailModal";
import {
  CraftFilterPills,
  type CraftFilterOption,
} from "@/components/ui/CraftFilterPills";
import { FavoriteButton } from "@/components/ui/FavoriteButton";
import {
  HangerOverlay,
  shouldShowHangerOverlay,
} from "@/components/ui/HangerOverlay";
import { WORKSHOP_MAP } from "@/data/catalog";
import {
  RACK_SPRING,
  SWAY_SPRING,
  getFadeCrossfadeVariants,
  resolveTransition,
} from "@/lib/motion";
import { getGarmentStockInfo } from "@/lib/stock";
import { useHydratedReducedMotion } from "@/lib/useHydratedReducedMotion";
import { buildGarmentInquiryUrl } from "@/lib/whatsapp";
import type { CraftId, Garment } from "@/types/domain";

export interface LivingRackProps {
  garments: Garment[];
  favorites: Set<string>;
  onToggleFavorite: (garmentId: string) => void;
  highlightedId?: string | null;
  onHighlightChange?: (garmentId: string) => void;
  onOpenGarment?: (garmentId: string) => void;
  showHeader?: boolean;
  showFilterPills?: boolean;
  activeFilter?: CraftId | "all" | "ready";
  onFilterChange?: (filter: CraftId | "all" | "ready") => void;
  manageModal?: boolean;
  onResetFilters?: () => void;
  totalCatalogCount?: number;
}

const CRAFT_FILTER_OPTIONS: ReadonlyArray<{ id: CraftId; label: string }> = [
  { id: "bordado", label: "Bordado y Deshilado" },
  { id: "medida", label: "A Medida" },
  { id: "lotes", label: "Por Lotes" },
  { id: "arreglos", label: "Arreglos" },
];

function getPartingX(distance: number): number {
  if (distance === 0) return 0;
  if (distance === -1) return -28;
  if (distance === 1) return 28;
  if (distance <= -2) return -20;
  return 20;
}

function getGarmentScale(
  isFeatured: boolean,
  distance: number,
  prefersReducedMotion: boolean | null,
): number {
  if (prefersReducedMotion) {
    return isFeatured ? 1.04 : 1;
  }
  if (isFeatured) return 1.12;
  return Math.abs(distance) === 1 ? 0.96 : 0.91;
}

function getGarmentOpacity(isFeatured: boolean, distance: number): number {
  if (isFeatured) return 1;
  return Math.abs(distance) === 1 ? 0.9 : 0.78;
}

export function LivingRack({
  garments,
  favorites,
  onToggleFavorite,
  highlightedId: highlightedIdProp,
  onHighlightChange,
  onOpenGarment,
  showHeader = false,
  showFilterPills = false,
  activeFilter,
  onFilterChange,
  manageModal = true,
  onResetFilters,
}: LivingRackProps) {
  const prefersReducedMotion = useHydratedReducedMotion();
  const isHighlightControlled = highlightedIdProp !== undefined;
  const [internalHighlightedId, setInternalHighlightedId] = useState<
    string | null
  >(() => garments[0]?.id ?? null);
  const [selectedGarmentId, setSelectedGarmentId] = useState<string | null>(
    null,
  );
  const garmentNodeRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const railRef = useRef<HTMLDivElement | null>(null);

  const highlightedId = isHighlightControlled
    ? highlightedIdProp
    : internalHighlightedId;

  const highlightedGarment =
    garments.find((garment) => garment.id === highlightedId) ??
    garments[0] ??
    null;

  const featuredIndex = highlightedGarment
    ? garments.findIndex((garment) => garment.id === highlightedGarment.id)
    : 0;

  const selectedGarment = selectedGarmentId
    ? (garments.find((garment) => garment.id === selectedGarmentId) ?? null)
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
  const highlightedStock = highlightedGarment
    ? getGarmentStockInfo(highlightedGarment)
    : null;

  const garmentCountLabel =
    garments.length === 1 ? "1 PRENDA" : `${garments.length} PRENDAS`;

  const craftPillOptions = useMemo<CraftFilterOption[]>(() => {
    const byCraft: Record<CraftId, number> = {
      bordado: 0,
      medida: 0,
      lotes: 0,
      arreglos: 0,
    };
    for (const garment of garments) {
      byCraft[garment.craftId] += 1;
    }
    return [
      { id: "all", label: "Todos", count: garments.length },
      ...CRAFT_FILTER_OPTIONS.map((option) => ({
        id: option.id,
        label: option.label,
        count: byCraft[option.id],
      })),
    ];
  }, [garments]);

  const rackTransition = resolveTransition(
    prefersReducedMotion,
    RACK_SPRING,
  );
  const swayTransition = resolveTransition(
    prefersReducedMotion,
    SWAY_SPRING,
  );
  const spotlightVariants = getFadeCrossfadeVariants(prefersReducedMotion);

  const setHighlighted = useCallback(
    (garmentId: string) => {
      if (!isHighlightControlled) {
        setInternalHighlightedId(garmentId);
      }
      onHighlightChange?.(garmentId);
    },
    [isHighlightControlled, onHighlightChange],
  );

  const scrollGarmentIntoView = useCallback(
    (garmentId: string) => {
      const node = garmentNodeRefs.current.get(garmentId);
      node?.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        inline: "center",
        block: "nearest",
      });
    },
    [prefersReducedMotion],
  );

  const openGarment = useCallback(
    (garmentId: string) => {
      setHighlighted(garmentId);
      onOpenGarment?.(garmentId);
      if (manageModal) {
        setSelectedGarmentId(garmentId);
      }
    },
    [manageModal, onOpenGarment, setHighlighted],
  );

  const stepHighlight = useCallback(
    (direction: -1 | 1) => {
      if (garments.length === 0) return;
      const currentIndex = Math.max(0, featuredIndex);
      const nextIndex =
        (currentIndex + direction + garments.length) % garments.length;
      const nextGarment = garments[nextIndex];
      if (!nextGarment) return;
      setHighlighted(nextGarment.id);
      scrollGarmentIntoView(nextGarment.id);
    },
    [featuredIndex, garments, scrollGarmentIntoView, setHighlighted],
  );

  useEffect(() => {
    if (garments.length === 0) {
      if (!isHighlightControlled) {
        setInternalHighlightedId(null);
      }
      return;
    }

    const stillPresent = garments.some(
      (garment) => garment.id === highlightedId,
    );
    if (!stillPresent) {
      const fallbackId = garments[0]?.id;
      if (!fallbackId) return;
      if (!isHighlightControlled) {
        setInternalHighlightedId(fallbackId);
      }
      onHighlightChange?.(fallbackId);
    }
  }, [
    garments,
    highlightedId,
    isHighlightControlled,
    onHighlightChange,
  ]);

  const handleRailKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      stepHighlight(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      stepHighlight(1);
    }
  };

  const showPills =
    showFilterPills && activeFilter !== undefined && onFilterChange;

  return (
    <section
      id="perchero"
      aria-label="Perchero vivo"
      className="overflow-hidden bg-gallery"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {showHeader ? (
          <header className="mx-auto max-w-2xl text-center">
            <div className="inline-flex items-center gap-3">
              <span className="h-px w-8 bg-gold" aria-hidden="true" />
              <p className="text-xs font-semibold tracking-[0.22em] text-ink-muted uppercase">
                EL PERCHERO VIVO
              </p>
            </div>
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
        ) : null}

        {showPills ? (
          <CraftFilterPills
            options={craftPillOptions}
            activeId={activeFilter === "ready" ? "all" : activeFilter}
            onSelect={(id) =>
              onFilterChange(id as CraftId | "all" | "ready")
            }
            layoutGroupId="living-rack-craft-pills"
            className={showHeader ? "mt-8" : undefined}
          />
        ) : null}

        <div
          ref={railRef}
          tabIndex={0}
          onKeyDown={handleRailKeyDown}
          aria-label="Riel de prendas. Usa las flechas izquierda y derecha para recorrer el perchero."
          className="relative mx-auto mt-10 max-w-6xl outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-crimson"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 top-[10px] z-30 sm:top-[12px] xl:top-[13px]"
          >
            <span className="absolute top-1/2 left-0 h-5 w-3.5 -translate-y-1/2 rounded-full border border-[#8E8A84] bg-gradient-to-b from-[#F5F4F1] via-[#C3BFB9] to-[#74706A] shadow-sm" />
            <span className="absolute top-1/2 right-0 h-5 w-3.5 -translate-y-1/2 rounded-full border border-[#8E8A84] bg-gradient-to-b from-[#F5F4F1] via-[#C3BFB9] to-[#74706A] shadow-sm" />
            <div
              data-testid="rack-chrome-rod"
              className="relative mx-2 h-2.5 rounded-full"
              style={{
                background:
                  "linear-gradient(180deg, #ffffff 0%, #f3f3f3 18%, #cfcfcf 42%, #9d9d9d 58%, #d8d8d8 78%, #f7f7f7 100%)",
                boxShadow:
                  "0 1px 2px rgba(26, 22, 20, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.95), inset 0 -1px 0 rgba(80, 80, 80, 0.18)",
              }}
            >
              <div className="absolute inset-x-5 top-[1px] h-[1.5px] rounded-full bg-white/85" />
            </div>
          </div>

          {garments.length > 1 ? (
            <>
              <button
                type="button"
                data-testid="rack-scroll-prev"
                aria-label="Prenda anterior"
                onClick={() => stepHighlight(-1)}
                className="absolute top-[42%] left-0 z-40 inline-flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border-warm bg-white/95 text-ink shadow-sm transition-colors hover:border-gold hover:text-crimson"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-testid="rack-scroll-next"
                aria-label="Prenda siguiente"
                onClick={() => stepHighlight(1)}
                className="absolute top-[42%] right-0 z-40 inline-flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border-warm bg-white/95 text-ink shadow-sm transition-colors hover:border-gold hover:text-crimson"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </>
          ) : null}

          {garments.length > 0 ? (
            <div className="no-scrollbar overflow-x-auto px-10 pt-0 sm:px-14">
              <div className="flex items-start justify-start">
                {garments.map((garment, idx) => {
                  const distance = idx - featuredIndex;
                  const isFeatured = distance === 0;
                  const partingX = getPartingX(distance);
                  const scale = getGarmentScale(
                    isFeatured,
                    distance,
                    prefersReducedMotion,
                  );
                  const opacity = getGarmentOpacity(isFeatured, distance);
                  const zIndex = isFeatured
                    ? 25
                    : Math.max(2, 15 - Math.abs(distance));

                  return (
                    <motion.button
                      key={garment.id}
                      ref={(node) => {
                        if (node) {
                          garmentNodeRefs.current.set(garment.id, node);
                        } else {
                          garmentNodeRefs.current.delete(garment.id);
                        }
                      }}
                      type="button"
                      data-testid="rack-garment-item"
                      data-garment-id={garment.id}
                      data-featured={isFeatured ? "true" : "false"}
                      data-parting-x={partingX}
                      onMouseEnter={() => setHighlighted(garment.id)}
                      onFocus={() => setHighlighted(garment.id)}
                      onPointerDown={(event) => {
                        if (event.button === 0) {
                          event.currentTarget.setPointerCapture(event.pointerId);
                        }
                      }}
                      onClick={() => openGarment(garment.id)}
                      aria-label={`Ver detalle de ${garment.title}, ${garment.priceLabel}`}
                      aria-pressed={isFeatured}
                      animate={{
                        x: prefersReducedMotion ? 0 : partingX,
                        scale,
                        opacity,
                      }}
                      transition={rackTransition}
                      style={{
                        zIndex,
                        transformOrigin: "50% 5.2%",
                      }}
                      className="relative -mx-3 flex shrink-0 cursor-pointer flex-col items-center pt-0 focus-visible:outline-2 focus-visible:outline-crimson sm:-mx-4 lg:-mx-5"
                    >
                      <motion.div
                        key={isFeatured ? "sway-active" : "sway-rest"}
                        style={{ transformOrigin: "top center" }}
                        initial={
                          isFeatured && !prefersReducedMotion
                            ? { rotate: -1.8 }
                            : false
                        }
                        animate={{ rotate: 0 }}
                        transition={swayTransition}
                        className={
                          isFeatured
                            ? "drop-shadow-[0_14px_20px_rgba(26,22,20,0.12)]"
                            : undefined
                        }
                      >
                        {shouldShowHangerOverlay(garment) ? (
                          <div className="relative aspect-[4/5] h-52 w-auto select-none sm:h-60 xl:h-[17rem]">
                            <HangerOverlay />
                            <img
                              src={garment.image}
                              alt={garment.title}
                              draggable={false}
                              className="relative z-10 h-full w-full object-contain object-top pt-[15%] mix-blend-multiply select-none"
                            />
                          </div>
                        ) : (
                          <img
                            src={garment.image}
                            alt={garment.title}
                            draggable={false}
                            className="aspect-[4/5] h-52 w-auto object-contain object-top mix-blend-multiply select-none sm:h-60 xl:h-[17rem]"
                          />
                        )}
                      </motion.div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="mx-auto my-12 max-w-md rounded-2xl border border-border-warm bg-linen px-6 py-8 text-center">
              <p className="text-sm font-medium text-ink">
                No hay prendas en esta categoría por ahora.
              </p>
              {onResetFilters ? (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="mt-4 cursor-pointer rounded-full bg-crimson px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-crimson-dark"
                >
                  Ver todas las prendas
                </button>
              ) : null}
            </div>
          )}
        </div>

        {highlightedGarment && highlightedWorkshop ? (
          <div
            data-testid="rack-spotlight"
            className="mx-auto mt-4 max-w-2xl text-center"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={highlightedGarment.id}
                variants={spotlightVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                <p className="text-xs font-bold tracking-[0.16em] text-ink uppercase sm:text-sm">
                  <span data-testid="rack-spotlight-title">
                    {highlightedGarment.title}
                  </span>{" "}
                  <span className="mx-1 text-ink-muted">·</span>{" "}
                  <span className="text-gold">
                    {highlightedGarment.priceLabel}
                  </span>
                </p>

                <p className="mt-2 inline-flex flex-wrap items-center justify-center gap-1.5 text-sm text-ink-muted">
                  <Link
                    href={`/talleres/${highlightedWorkshop.slug}`}
                    className="inline-flex items-center gap-1 font-semibold text-ink underline-offset-4 hover:text-crimson hover:underline"
                  >
                    <span>{highlightedWorkshop.name}</span>
                    {highlightedWorkshop.verified ? (
                      <CheckCircle2
                        className="h-4 w-4 text-whatsapp"
                        aria-label="Taller verificado"
                      />
                    ) : null}
                  </Link>
                  <span>·</span>
                  <span>
                    Barrio {highlightedWorkshop.neighborhood},{" "}
                    {highlightedWorkshop.city}
                  </span>
                  {highlightedStock ? (
                    <>
                      <span>·</span>
                      <span
                        data-testid="rack-spotlight-stock"
                        data-stock-count={highlightedStock.count}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${highlightedStock.badgeClassName}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${highlightedStock.dotClassName}`}
                          aria-hidden="true"
                        />
                        {highlightedStock.shortLabel}
                      </span>
                    </>
                  ) : null}
                </p>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  {highlightedWhatsappUrl ? (
                    <a
                      href={highlightedWhatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="rack-spotlight-whatsapp"
                      className="inline-flex items-center gap-2 rounded-full bg-whatsapp px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-whatsapp-hover sm:text-sm"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      <span>Cotizar por WhatsApp</span>
                    </a>
                  ) : null}

                  <button
                    type="button"
                    data-testid="rack-spotlight-detail"
                    onClick={() => openGarment(highlightedGarment.id)}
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

                  <FavoriteButton
                    isFavorite={isHighlightedFavorite}
                    onToggle={() => onToggleFavorite(highlightedGarment.id)}
                    garmentTitle={highlightedGarment.title}
                    testId="rack-spotlight-favorite"
                    size="sm"
                  />
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        ) : null}

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-border-warm/70 pt-5 text-[11px] font-semibold tracking-[0.2em] text-ink-muted uppercase sm:flex-row">
          <span>EXPLORA LA VITRINA · {garmentCountLabel}</span>
          <span>TALLERES VERIFICADOS DE CARTAGO</span>
        </div>
      </div>

      {manageModal ? (
        <GarmentDetailModal
          garment={selectedGarment}
          garments={garments}
          isFavorite={
            selectedGarment ? favorites.has(selectedGarment.id) : false
          }
          onClose={() => setSelectedGarmentId(null)}
          onSelectGarment={(garmentId) => {
            setSelectedGarmentId(garmentId);
            setHighlighted(garmentId);
          }}
          onToggleFavorite={onToggleFavorite}
        />
      ) : null}
    </section>
  );
}
