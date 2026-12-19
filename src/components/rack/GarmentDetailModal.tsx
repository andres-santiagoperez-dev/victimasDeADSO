"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Heart,
  Layers,
  MessageCircle,
  Mic,
  Scissors,
  Sparkles,
  X,
} from "lucide-react";
import { CRAFT_MAP, WORKSHOP_MAP } from "@/data/catalog";
import { buildGarmentInquiryUrl } from "@/lib/whatsapp";
import type { Garment } from "@/types/domain";

interface GarmentDetailModalProps {
  garment: Garment | null;
  garments: Garment[];
  isFavorite: boolean;
  onClose: () => void;
  onSelectGarment: (garmentId: string) => void;
  onToggleFavorite: (garmentId: string) => void;
}

type DetailTab = "vista" | "ficha";

export function GarmentDetailModal({
  garment,
  garments,
  isFavorite,
  onClose,
  onSelectGarment,
  onToggleFavorite,
}: GarmentDetailModalProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<DetailTab>("vista");
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const isOpen = garment !== null;
  const currentIndex = garment
    ? garments.findIndex((item) => item.id === garment.id)
    : -1;
  const hasMultiple = garments.length > 1 && currentIndex !== -1;

  useEffect(() => {
    if (!isOpen) {
      setActiveTab("vista");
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
        const prevIndex =
          (currentIndex - 1 + garments.length) % garments.length;
        onSelectGarment(garments[prevIndex].id);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        const nextIndex = (currentIndex + 1) % garments.length;
        onSelectGarment(garments[nextIndex].id);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, garments, currentIndex, hasMultiple, onClose, onSelectGarment]);

  const handlePrevious = () => {
    if (!hasMultiple) return;
    const prevIndex = (currentIndex - 1 + garments.length) % garments.length;
    onSelectGarment(garments[prevIndex].id);
  };

  const handleNext = () => {
    if (!hasMultiple) return;
    const nextIndex = (currentIndex + 1) % garments.length;
    onSelectGarment(garments[nextIndex].id);
  };

  const workshop = garment ? WORKSHOP_MAP.get(garment.workshopSlug) : undefined;
  const craft = garment ? CRAFT_MAP.get(garment.craftId) : undefined;
  const whatsappUrl =
    garment && workshop ? buildGarmentInquiryUrl(garment, workshop) : null;

  return (
    <AnimatePresence>
      {garment !== null ? (
        <motion.div
          key="garment-detail-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="garment-modal-title"
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.01 : 0.22 }}
          className="fixed inset-0 z-50 flex flex-col bg-white/92 backdrop-blur-xl"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              onClose();
            }
          }}
        >
          {/* Top bar */}
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 pt-4 sm:px-8 sm:pt-6">
            <div className="flex items-center gap-2.5 text-xs font-medium tracking-[0.14em] text-ink-muted uppercase">
              <span>{craft ? craft.name : "Vitrina Cartago"}</span>
              {hasMultiple ? (
                <span className="text-ink-muted/70">
                  · {currentIndex + 1} / {garments.length}
                </span>
              ) : null}
            </div>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Cerrar detalle"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border-warm bg-white px-4 py-2 text-xs font-semibold tracking-[0.08em] text-ink uppercase shadow-xs transition-colors hover:border-ink hover:bg-linen"
            >
              <span>Cerrar</span>
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Main stage */}
          <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-6 sm:px-12">
            {/* Prev / Next arrows */}
            {hasMultiple ? (
              <>
                <button
                  type="button"
                  onClick={handlePrevious}
                  aria-label="Prenda anterior"
                  className="fixed top-1/2 left-3 z-10 hidden -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border-warm bg-white/95 p-3 text-ink shadow-md transition-all hover:scale-105 hover:border-gold sm:left-6 md:inline-flex"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Siguiente prenda"
                  className="fixed top-1/2 right-3 z-10 hidden -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border-warm bg-white/95 p-3 text-ink shadow-md transition-all hover:scale-105 hover:border-gold sm:right-6 md:inline-flex"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </>
            ) : null}

            <motion.div
              key={garment.id}
              initial={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, y: 10, scale: 0.985 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }
              }
              transition={{ duration: prefersReducedMotion ? 0.01 : 0.24 }}
              className="flex w-full max-w-2xl flex-col items-center text-center"
            >
              {/* Status pills */}
              <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
                {garment.source === "telegram" ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-gold/40 bg-linen px-3 py-1 text-[11px] font-semibold tracking-wide text-crimson">
                    <Sparkles className="h-3 w-3 text-gold" aria-hidden="true" />
                    Nuevo · Publicado por Telegram
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1 rounded-full border border-border-warm bg-linen px-3 py-1 text-[11px] font-medium text-ink-muted">
                  {garment.readyToShip
                    ? "Entrega inmediata"
                    : `Confección en ${garment.turnaroundDays} días`}
                </span>
              </div>

              {/* Center Stage: Garment View vs Craft Spec */}
              {activeTab === "vista" ? (
                <div className="relative flex min-h-[260px] w-full items-center justify-center py-2 sm:min-h-[320px]">
                  <img
                    src={garment.image}
                    alt={garment.title}
                    draggable={false}
                    className="max-h-[44vh] w-auto object-contain mix-blend-multiply drop-shadow-2xl select-none"
                  />
                </div>
              ) : (
                <div className="my-2 w-full rounded-2xl border border-border-warm bg-linen/85 p-5 text-left shadow-sm sm:p-6">
                  <p className="text-sm leading-relaxed text-ink">
                    {garment.description}
                  </p>

                  <dl className="mt-4 grid grid-cols-1 gap-3 border-t border-border-warm pt-4 sm:grid-cols-3">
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

                    {garment.sizes.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-semibold tracking-[0.12em] text-ink-muted uppercase">
                          Tallas
                        </span>
                        {garment.sizes.map((size) => (
                          <span
                            key={size}
                            className="rounded-md border border-border-warm bg-linen px-2 py-0.5 text-xs font-semibold text-ink"
                          >
                            {size}
                          </span>
                        ))}
                      </div>
                    ) : null}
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
                </div>
              )}

              {/* Toggle pill underneath stage */}
              <div
                role="group"
                aria-label="Cambiar vista de la prenda"
                className="mt-3 inline-flex items-center rounded-full border border-border-warm bg-linen p-1"
              >
                <button
                  type="button"
                  onClick={() => setActiveTab("vista")}
                  aria-pressed={activeTab === "vista"}
                  className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                    activeTab === "vista"
                      ? "bg-white text-ink shadow-xs"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  Vista prenda
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("ficha")}
                  aria-pressed={activeTab === "ficha"}
                  className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                    activeTab === "ficha"
                      ? "bg-white text-ink shadow-xs"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  Ficha artesanal
                </button>
              </div>

              {/* Spaced uppercase name + price */}
              <div className="mt-6 flex flex-col items-center gap-1.5">
                <h2
                  id="garment-modal-title"
                  className="text-base font-bold tracking-[0.16em] text-ink uppercase sm:text-lg"
                >
                  {garment.title}
                </h2>
                <p className="text-lg font-bold tracking-wide text-gold sm:text-xl">
                  {garment.priceLabel}
                </p>

                <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border-warm bg-linen/80 px-2.5 py-1 text-xs font-medium text-ink">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full border border-ink/20"
                      style={{ backgroundColor: garment.colorHex }}
                      aria-hidden="true"
                    />
                    <span>{garment.color}</span>
                  </span>
                  {garment.sizes.length > 0 ? (
                    <div
                      className="flex flex-wrap items-center justify-center gap-1"
                      aria-label="Tallas disponibles"
                    >
                      {garment.sizes.map((size) => (
                        <span
                          key={size}
                          className="rounded-md border border-border-warm bg-white px-2 py-0.5 text-[11px] font-semibold text-ink"
                        >
                          {size}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>

              {/* Verified workshop card strip */}
              {workshop ? (
                <Link
                  href={`/talleres/${workshop.slug}`}
                  onClick={onClose}
                  className="mt-4 inline-flex items-center gap-3 rounded-2xl border border-border-warm bg-linen/70 px-4 py-2.5 text-left transition-colors hover:border-gold hover:bg-linen"
                >
                  <div className="flex flex-col">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
                      {workshop.name}
                      {workshop.verified ? (
                        <CheckCircle2
                          className="h-4 w-4 text-whatsapp"
                          aria-label="Taller verificado"
                        />
                      ) : null}
                    </span>
                    <span className="text-xs text-ink-muted">
                      Maestra {workshop.masterName} · Barrio{" "}
                      {workshop.neighborhood}, {workshop.city}
                    </span>
                  </div>
                </Link>
              ) : null}

              {/* Primary CTA row */}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                {whatsappUrl ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-whatsapp px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-whatsapp-hover"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Cotizar por WhatsApp</span>
                  </a>
                ) : null}

                <button
                  type="button"
                  onClick={() => onToggleFavorite(garment.id)}
                  aria-pressed={isFavorite}
                  aria-label={
                    isFavorite ? "Quitar de guardados" : "Guardar prenda"
                  }
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-3 text-sm font-medium transition-colors ${
                    isFavorite
                      ? "border-crimson bg-crimson/10 text-crimson"
                      : "border-border-warm bg-white text-ink hover:border-gold"
                  }`}
                >
                  <Heart
                    className={`h-4 w-4 ${isFavorite ? "fill-crimson text-crimson" : ""}`}
                    aria-hidden="true"
                  />
                  <span className="sr-only sm:not-sr-only">
                    {isFavorite ? "Guardada" : "Guardar"}
                  </span>
                </button>

                {workshop ? (
                  <Link
                    href={`/talleres/${workshop.slug}`}
                    onClick={onClose}
                    className="inline-flex items-center rounded-full px-4 py-3 text-sm font-semibold text-ink underline-offset-4 transition-colors hover:text-crimson hover:underline"
                  >
                    Ver perfil del taller
                  </Link>
                ) : null}
              </div>

              {/* Mobile prev/next controls */}
              {hasMultiple ? (
                <div className="mt-6 flex items-center gap-4 md:hidden">
                  <button
                    type="button"
                    onClick={handlePrevious}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border-warm bg-white px-4 py-2 text-xs font-semibold text-ink"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    Anterior
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border-warm bg-white px-4 py-2 text-xs font-semibold text-ink"
                  >
                    Siguiente
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ) : null}
            </motion.div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
