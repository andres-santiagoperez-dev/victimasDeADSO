"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  type PanInfo,
} from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Layers,
  MessageCircle,
  Mic,
  Package,
  Scissors,
  X,
} from "lucide-react";
import { FavoriteButton } from "@/components/ui/FavoriteButton";
import {
  HangerOverlay,
  shouldShowHangerOverlay,
} from "@/components/ui/HangerOverlay";
import { CRAFT_MAP, WORKSHOP_MAP } from "@/data/catalog";
import {
  EDITORIAL_EASE,
  MODAL_SPRING,
  PILL_SPRING,
  resolveTransition,
} from "@/lib/motion";
import { getGarmentStockInfo } from "@/lib/stock";
import { useHydratedReducedMotion } from "@/lib/useHydratedReducedMotion";
import { buildGarmentInquiryUrl } from "@/lib/whatsapp";
import type { Garment, GarmentSize } from "@/types/domain";

export interface GarmentDetailModalProps {
  garment: Garment | null;
  garments: Garment[];
  isFavorite: boolean;
  onClose: () => void;
  onSelectGarment: (garmentId: string) => void;
  onToggleFavorite: (garmentId: string) => void;
}

type DetailTab = "vista" | "ficha";
type SlideDirection = 1 | -1;

const SWIPE_THRESHOLD_PX = 55;

function wrapIndex(index: number, length: number): number {
  return (index + length) % length;
}

export function GarmentDetailModal({
  garment,
  garments,
  isFavorite,
  onClose,
  onSelectGarment,
  onToggleFavorite,
}: GarmentDetailModalProps) {
  const prefersReducedMotion = useHydratedReducedMotion();
  const [activeTab, setActiveTab] = useState<DetailTab>("vista");
  const [selectedSize, setSelectedSize] = useState<GarmentSize | undefined>(
    garment?.sizes[0],
  );
  const [direction, setDirection] = useState<SlideDirection>(1);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const isOpen = garment !== null;
  const currentIndex = garment
    ? garments.findIndex((item) => item.id === garment.id)
    : -1;
  const hasMultiple = garments.length > 1 && currentIndex !== -1;
  const showFarNeighbors = garments.length >= 5 && currentIndex !== -1;

  const prevGarment =
    hasMultiple
      ? garments[wrapIndex(currentIndex - 1, garments.length)]
      : null;
  const nextGarment =
    hasMultiple
      ? garments[wrapIndex(currentIndex + 1, garments.length)]
      : null;
  const prevFarGarment =
    showFarNeighbors
      ? garments[wrapIndex(currentIndex - 2, garments.length)]
      : null;
  const nextFarGarment =
    showFarNeighbors
      ? garments[wrapIndex(currentIndex + 2, garments.length)]
      : null;

  useEffect(() => {
    setSelectedSize(garment?.sizes[0]);
  }, [garment?.id, garment?.sizes]);

  useEffect(() => {
    if (!isOpen) {
      setActiveTab("vista");
      setDirection(1);
      return;
    }

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 20);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      previousFocusRef.current?.focus();
    };
  }, [isOpen]);

  const handlePrevious = useCallback(() => {
    if (!hasMultiple) return;
    setDirection(-1);
    onSelectGarment(garments[wrapIndex(currentIndex - 1, garments.length)].id);
  }, [hasMultiple, currentIndex, garments, onSelectGarment]);

  const handleNext = useCallback(() => {
    if (!hasMultiple) return;
    setDirection(1);
    onSelectGarment(garments[wrapIndex(currentIndex + 1, garments.length)].id);
  }, [hasMultiple, currentIndex, garments, onSelectGarment]);

  const handleSelectNeighbor = (
    garmentId: string,
    nextDirection: SlideDirection,
  ) => {
    setDirection(nextDirection);
    onSelectGarment(garmentId);
  };

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (!hasMultiple) {
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        handlePrevious();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        handleNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, hasMultiple, onClose, handlePrevious, handleNext]);

  const workshop = garment ? WORKSHOP_MAP.get(garment.workshopSlug) : undefined;
  const craft = garment ? CRAFT_MAP.get(garment.craftId) : undefined;
  const stockInfo = garment ? getGarmentStockInfo(garment) : null;
  const showHangerOverlay = garment ? shouldShowHangerOverlay(garment) : false;
  const whatsappUrl =
    garment && workshop
      ? buildGarmentInquiryUrl(garment, workshop, selectedSize)
      : null;

  const modalTransition = resolveTransition(prefersReducedMotion, {
    duration: 0.22,
    ease: EDITORIAL_EASE,
  });
  const slideTransition = resolveTransition(prefersReducedMotion, MODAL_SPRING);
  const pillTransition = resolveTransition(prefersReducedMotion, PILL_SPRING);
  const fadeTransition = resolveTransition(prefersReducedMotion, {
    duration: 0.28,
    ease: EDITORIAL_EASE,
  });

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (!hasMultiple || prefersReducedMotion) {
      return;
    }

    if (info.offset.x < -SWIPE_THRESHOLD_PX) {
      handleNext();
    } else if (info.offset.x > SWIPE_THRESHOLD_PX) {
      handlePrevious();
    }
  };

  return (
    <AnimatePresence>
      {garment !== null ? (
        <motion.div
          key="garment-detail-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="garment-modal-title"
          data-testid="garment-detail-modal"
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
          transition={modalTransition}
          className="fixed inset-0 z-[70] flex flex-col overflow-x-hidden overflow-y-auto bg-gallery"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              onClose();
            }
          }}
        >
          <div
            className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 pt-4 sm:px-8 sm:pt-6"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex min-w-0 items-center gap-2.5 text-xs font-medium tracking-[0.14em] text-ink-muted uppercase">
              <span className="truncate">
                {craft ? craft.name : "Vitrina Cartago"}
              </span>
              <span className="shrink-0 text-ink-muted/70">
                {currentIndex + 1} / {garments.length}
              </span>
            </div>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Cerrar detalle"
              data-testid="modal-close-btn"
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-border-warm bg-white px-4 py-2 text-xs font-semibold tracking-[0.08em] text-ink uppercase shadow-xs transition-colors hover:border-ink hover:bg-linen"
            >
              <span>Cerrar</span>
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div
            className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col items-center px-4 py-5 sm:px-8 sm:py-6"
            onClick={(event) => event.stopPropagation()}
          >
            <AnimatePresence mode="wait" initial={false}>
              {activeTab === "vista" ? (
                <motion.div
                  key="modal-vista-stage"
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
                  transition={fadeTransition}
                  className="relative h-[min(44vh,380px)] w-full overflow-hidden sm:h-[min(48vh,460px)] lg:h-[min(50vh,500px)]"
                >
                  <div
                    data-testid="modal-chrome-rod"
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-3 top-[14px] z-20 h-2.5 rounded-full sm:inset-x-6 sm:top-[18px]"
                    style={{
                      background:
                        "linear-gradient(180deg, #ffffff 0%, #f3f3f3 18%, #cfcfcf 42%, #9d9d9d 58%, #d8d8d8 78%, #f7f7f7 100%)",
                      boxShadow:
                        "0 1px 2px rgba(26, 22, 20, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.95), inset 0 -1px 0 rgba(80, 80, 80, 0.18)",
                    }}
                  />

                  {prevFarGarment ? (
                    <button
                      type="button"
                      onClick={() =>
                        handleSelectNeighbor(prevFarGarment.id, -1)
                      }
                      aria-label={`Ver ${prevFarGarment.title}`}
                      className="absolute top-0 left-0 z-[3] hidden h-full w-[18%] origin-[50%_3%] cursor-pointer overflow-visible lg:block"
                      style={{
                        filter: "blur(9px)",
                        transform: "scale(0.64)",
                        opacity: 0.22,
                      }}
                    >
                      <img
                        src={prevFarGarment.image}
                        alt=""
                        draggable={false}
                        className="pointer-events-none h-full w-auto object-contain mix-blend-multiply select-none"
                      />
                    </button>
                  ) : null}

                  {nextFarGarment ? (
                    <button
                      type="button"
                      onClick={() =>
                        handleSelectNeighbor(nextFarGarment.id, 1)
                      }
                      aria-label={`Ver ${nextFarGarment.title}`}
                      className="absolute top-0 right-0 z-[3] hidden h-full w-[18%] origin-[50%_3%] cursor-pointer overflow-visible lg:block"
                      style={{
                        filter: "blur(9px)",
                        transform: "scale(0.64)",
                        opacity: 0.22,
                      }}
                    >
                      <img
                        src={nextFarGarment.image}
                        alt=""
                        draggable={false}
                        className="pointer-events-none ml-auto h-full w-auto object-contain mix-blend-multiply select-none"
                      />
                    </button>
                  ) : null}

                  {prevGarment ? (
                    <button
                      type="button"
                      onClick={() => handleSelectNeighbor(prevGarment.id, -1)}
                      aria-label={`Ver ${prevGarment.title}`}
                      data-testid="modal-neighbor-prev"
                      className="absolute top-0 -left-6 z-[15] h-full w-[28%] origin-[50%_3%] scale-[0.78] cursor-pointer overflow-visible opacity-45 mix-blend-multiply transition-opacity hover:opacity-65 sm:left-0 sm:w-[26%] md:left-2"
                      style={{ filter: "blur(5px)" }}
                    >
                      <img
                        src={prevGarment.image}
                        alt=""
                        draggable={false}
                        className="pointer-events-none h-full w-auto object-contain mix-blend-multiply select-none"
                      />
                    </button>
                  ) : null}

                  {nextGarment ? (
                    <button
                      type="button"
                      onClick={() => handleSelectNeighbor(nextGarment.id, 1)}
                      aria-label={`Ver ${nextGarment.title}`}
                      data-testid="modal-neighbor-next"
                      className="absolute top-0 -right-6 z-[15] h-full w-[28%] origin-[50%_3%] scale-[0.78] cursor-pointer overflow-visible opacity-45 mix-blend-multiply transition-opacity hover:opacity-65 sm:right-0 sm:w-[26%] md:right-2"
                      style={{ filter: "blur(5px)" }}
                    >
                      <img
                        src={nextGarment.image}
                        alt=""
                        draggable={false}
                        className="pointer-events-none ml-auto h-full w-auto object-contain mix-blend-multiply select-none"
                      />
                    </button>
                  ) : null}

                  <div className="absolute inset-0 z-10 flex items-start justify-center">
                    <AnimatePresence custom={direction} initial={false} mode="popLayout">
                      <motion.div
                        key={garment.id}
                        custom={direction}
                        initial={
                          prefersReducedMotion
                            ? { opacity: 1, x: 0, scale: 1 }
                            : {
                                opacity: 0,
                                x: direction * 72,
                                scale: 0.94,
                              }
                        }
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={
                          prefersReducedMotion
                            ? { opacity: 1, x: 0, scale: 1 }
                            : {
                                opacity: 0,
                                x: direction * -72,
                                scale: 0.94,
                              }
                        }
                        transition={slideTransition}
                        drag={
                          hasMultiple && !prefersReducedMotion ? "x" : false
                        }
                        dragConstraints={{ left: 0, right: 0 }}
                        dragElastic={0.18}
                        onDragEnd={handleDragEnd}
                        className="flex aspect-[4/5] h-full max-w-[85%] cursor-grab items-center justify-center overflow-hidden rounded-2xl bg-white p-3 active:cursor-grabbing sm:p-4"
                        style={{ top: 0 }}
                      >
                        {showHangerOverlay ? (
                          <div className="relative flex h-full w-full items-start justify-center bg-white select-none">
                            <HangerOverlay />
                            <img
                              src={garment.image}
                              alt={garment.title}
                              draggable={false}
                              data-testid="modal-active-garment"
                              className="relative z-10 h-full w-full object-contain object-top pt-[15%] select-none"
                              style={{ filter: "blur(0px)" }}
                            />
                          </div>
                        ) : (
                          <img
                            src={garment.image}
                            alt={garment.title}
                            draggable={false}
                            data-testid="modal-active-garment"
                            className="h-full w-full object-contain select-none"
                            style={{ filter: "blur(0px)" }}
                          />
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  {hasMultiple ? (
                    <>
                      <button
                        type="button"
                        onClick={handlePrevious}
                        aria-label="Prenda anterior"
                        data-testid="modal-prev-btn"
                        className="absolute top-1/2 left-1 z-30 inline-flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border-warm bg-white/95 text-ink shadow-md transition-colors hover:border-gold sm:left-2 sm:h-11 sm:w-11"
                      >
                        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={handleNext}
                        aria-label="Siguiente prenda"
                        data-testid="modal-next-btn"
                        className="absolute top-1/2 right-1 z-30 inline-flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border-warm bg-white/95 text-ink shadow-md transition-colors hover:border-gold sm:right-2 sm:h-11 sm:w-11"
                      >
                        <ChevronRight className="h-5 w-5" aria-hidden="true" />
                      </button>
                    </>
                  ) : null}
                </motion.div>
              ) : (
                <motion.div
                  key="modal-ficha-panel"
                  data-testid="modal-ficha-panel"
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
                  transition={fadeTransition}
                  className="my-2 w-full max-w-2xl rounded-2xl border border-border-warm bg-linen/85 p-5 text-left shadow-sm sm:p-6"
                >
                  <p className="text-sm leading-relaxed text-ink">
                    {garment.description}
                  </p>

                  <dl className="mt-4 grid grid-cols-1 gap-3 border-t border-border-warm pt-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl bg-white/80 p-3">
                      <dt className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.12em] text-ink-muted uppercase">
                        <Layers
                          className="h-3.5 w-3.5 text-gold"
                          aria-hidden="true"
                        />
                        Tela
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-ink">
                        {garment.fabric}
                      </dd>
                    </div>

                    <div className="rounded-xl bg-white/80 p-3">
                      <dt className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.12em] text-ink-muted uppercase">
                        <Scissors
                          className="h-3.5 w-3.5 text-crimson"
                          aria-hidden="true"
                        />
                        Técnica
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-ink">
                        {garment.technique}
                      </dd>
                    </div>

                    <div className="rounded-xl bg-white/80 p-3">
                      <dt className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.12em] text-ink-muted uppercase">
                        <Clock
                          className="h-3.5 w-3.5 text-whatsapp"
                          aria-hidden="true"
                        />
                        Tiempo
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-ink">
                        {garment.readyToShip
                          ? `Lista hoy (${garment.turnaroundDays} días)`
                          : `${garment.turnaroundDays} días hábiles`}
                      </dd>
                    </div>

                    {stockInfo ? (
                      <div
                        data-testid="modal-ficha-stock"
                        className="rounded-xl bg-white/80 p-3"
                      >
                        <dt className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.12em] text-ink-muted uppercase">
                          <Package
                            className="h-3.5 w-3.5 text-crimson"
                            aria-hidden="true"
                          />
                          Stock
                        </dt>
                        <dd className="mt-1 text-sm font-medium text-ink">
                          {stockInfo.detailLabel}
                        </dd>
                      </div>
                    ) : null}
                  </dl>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white/80 p-3">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold tracking-[0.12em] text-ink-muted uppercase">
                        Color
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-ink">
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-full border border-ink/20"
                          style={{ backgroundColor: garment.colorHex }}
                          aria-hidden="true"
                        />
                        <span>{garment.color}</span>
                      </span>
                    </div>
                  </div>

                  {garment.detailNote ? (
                    <p className="mt-3 text-xs leading-relaxed text-ink-muted">
                      {garment.detailNote}
                    </p>
                  ) : null}

                  {garment.source === "telegram" &&
                  garment.publishedFromAudioSummary ? (
                    <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-gold/35 bg-white p-3.5">
                      <Mic
                        className="mt-0.5 h-4 w-4 shrink-0 text-crimson"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-[11px] font-semibold tracking-[0.1em] text-crimson uppercase">
                          Resumen de voz del taller
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-ink">
                          “{garment.publishedFromAudioSummary}”
                        </p>
                      </div>
                    </div>
                  ) : null}
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-4 flex w-full max-w-2xl flex-col items-center text-center">
              <h2
                id="garment-modal-title"
                data-testid="modal-garment-title"
                className="text-base font-bold tracking-[0.18em] text-ink uppercase sm:text-lg"
              >
                {garment.title}
              </h2>
              <p className="mt-1.5 text-lg font-semibold text-gold sm:text-xl">
                {garment.priceLabel}
              </p>

              <div
                role="group"
                aria-label="Cambiar vista de la prenda"
                className="relative mt-4 inline-flex items-center rounded-full border border-border-warm bg-linen p-1"
              >
                {(
                  [
                    { id: "vista", label: "Vista prenda", testId: "modal-tab-vista" },
                    { id: "ficha", label: "Ficha artesanal", testId: "modal-tab-ficha" },
                  ] as const
                ).map((tab) => {
                  const isActive = activeTab === tab.id;

                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      aria-pressed={isActive}
                      data-testid={tab.testId}
                      className={`relative cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                        isActive ? "text-ink" : "text-ink-muted hover:text-ink"
                      }`}
                    >
                      {isActive ? (
                        <motion.span
                          layoutId="modal-view-tab"
                          className="absolute inset-0 rounded-full bg-white shadow-xs"
                          transition={pillTransition}
                          aria-hidden="true"
                        />
                      ) : null}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {garment.sizes.length > 0 ? (
                <div
                  data-testid="modal-size-selector"
                  className="mt-4 flex flex-wrap items-center justify-center gap-2"
                  role="group"
                  aria-label="Seleccionar talla"
                >
                  {garment.sizes.map((size) => {
                    const isSelected = selectedSize === size;
                    const isMadeToMeasure = size === "A medida";

                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSelectedSize(size)}
                        aria-pressed={isSelected}
                        data-testid={`modal-size-${size}`}
                        className={`inline-flex h-10 min-w-10 cursor-pointer items-center justify-center rounded-full border px-3 text-xs font-semibold transition-colors ${
                          isMadeToMeasure ? "min-w-[5.5rem]" : ""
                        } ${
                          isSelected
                            ? "border-ink bg-ink text-white ring-2 ring-ink/20 ring-offset-2"
                            : "border-border-warm bg-white text-ink hover:border-crimson"
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              ) : null}

              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                {whatsappUrl ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="modal-whatsapp-cta"
                    className="inline-flex items-center gap-2 rounded-full bg-whatsapp px-7 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-whatsapp-hover"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Cotizar por WhatsApp</span>
                  </a>
                ) : null}

                <FavoriteButton
                  isFavorite={isFavorite}
                  onToggle={() => onToggleFavorite(garment.id)}
                  garmentTitle={garment.title}
                  variant="icon"
                  size="lg"
                  testId="modal-favorite-btn"
                />
              </div>

              {workshop ? (
                <div className="mt-3 flex flex-col items-center gap-1.5">
                  <Link
                    href={`/talleres/${workshop.slug}`}
                    onClick={onClose}
                    className="text-sm font-medium text-ink underline underline-offset-4 transition-colors hover:text-crimson"
                  >
                    Ver taller · {workshop.name} ({workshop.neighborhood})
                  </Link>
                  <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-medium tracking-wide text-ink-muted">
                    {stockInfo ? (
                      <span
                        data-testid="modal-stock-badge"
                        data-stock-count={stockInfo.count}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${stockInfo.badgeClassName}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${stockInfo.dotClassName}`}
                          aria-hidden="true"
                        />
                        {stockInfo.shortLabel}
                      </span>
                    ) : null}
                    <span>
                      {garment.readyToShip
                        ? "Entrega inmediata"
                        : `Confección en ${garment.turnaroundDays} días`}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs font-medium tracking-wide text-ink-muted">
                  {stockInfo ? (
                    <span
                      data-testid="modal-stock-badge"
                      data-stock-count={stockInfo.count}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${stockInfo.badgeClassName}`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${stockInfo.dotClassName}`}
                        aria-hidden="true"
                      />
                      {stockInfo.shortLabel}
                    </span>
                  ) : null}
                  <span>
                    {garment.readyToShip
                      ? "Entrega inmediata"
                      : `Confección en ${garment.turnaroundDays} días`}
                  </span>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
