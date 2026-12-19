"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  Heart,
  MessageCircle,
  RotateCcw,
} from "lucide-react";
import { useFavorites } from "@/components/favorites/FavoritesContext";
import { GarmentDetailModal } from "@/components/rack/GarmentDetailModal";
import { GARMENT_SIZES } from "@/data/catalog";
import {
  buildGarmentInquiryUrl,
  buildWorkshopInquiryUrl,
} from "@/lib/whatsapp";
import type {
  Garment,
  GarmentColor,
  GarmentSize,
  Workshop,
} from "@/types/domain";

interface WorkshopGarmentsClientProps {
  workshop: Workshop;
  garments: Garment[];
}

export function WorkshopGarmentsClient({
  workshop,
  garments,
}: WorkshopGarmentsClientProps) {
  const { favoriteSet, toggleFavorite } = useFavorites();
  const [selectedSize, setSelectedSize] = useState<GarmentSize | null>(null);
  const [selectedColor, setSelectedColor] = useState<GarmentColor | null>(null);
  const [readyOnly, setReadyOnly] = useState(false);
  const [selectedGarmentId, setSelectedGarmentId] = useState<string | null>(
    null,
  );

  const availableSizes = useMemo(() => {
    const present = new Set<GarmentSize>();
    for (const garment of garments) {
      for (const size of garment.sizes) {
        present.add(size);
      }
    }
    return GARMENT_SIZES.filter((size) => present.has(size));
  }, [garments]);

  const availableColors = useMemo(() => {
    const colorMap = new Map<GarmentColor, string>();
    for (const garment of garments) {
      if (!colorMap.has(garment.color)) {
        colorMap.set(garment.color, garment.colorHex);
      }
    }
    return Array.from(colorMap.entries()).map(([name, hex]) => ({
      name,
      hex,
    }));
  }, [garments]);

  const readyCount = useMemo(
    () => garments.filter((garment) => garment.readyToShip).length,
    [garments],
  );

  const filteredGarments = useMemo(() => {
    return garments.filter((garment) => {
      if (selectedSize && !garment.sizes.includes(selectedSize)) {
        return false;
      }
      if (selectedColor && garment.color !== selectedColor) {
        return false;
      }
      if (readyOnly && !garment.readyToShip) {
        return false;
      }
      return true;
    });
  }, [garments, selectedSize, selectedColor, readyOnly]);

  const hasActiveFilters =
    selectedSize !== null || selectedColor !== null || readyOnly;

  function resetFilters() {
    setSelectedSize(null);
    setSelectedColor(null);
    setReadyOnly(false);
  }

  const selectedGarment = selectedGarmentId
    ? (garments.find((garment) => garment.id === selectedGarmentId) ?? null)
    : null;

  const modalGarments =
    filteredGarments.some((garment) => garment.id === selectedGarmentId)
      ? filteredGarments
      : garments;

  const workshopWhatsappUrl = buildWorkshopInquiryUrl(workshop);

  return (
    <section className="bg-gallery py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Prendas publicadas por {workshop.name}
            </h2>
            <p className="mt-1.5 text-sm text-ink-muted">
              Piezas reales de {workshop.masterName} listas para entrega o
              confección bajo pedido.
            </p>
          </div>
          <span className="inline-flex w-fit items-center rounded-full border border-border-warm bg-linen px-3.5 py-1 text-xs font-semibold text-ink">
            {garments.length === 1
              ? "1 prenda publicada"
              : `${garments.length} prendas publicadas`}
          </span>
        </div>

        {garments.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-border-warm bg-linen p-10 text-center">
            <p className="font-display text-2xl font-semibold text-ink">
              Este taller trabaja principalmente bajo encargo directo
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
              Escríbele a {workshop.masterName} por WhatsApp para cotizar
              medidas, tiempos y telas disponibles.
            </p>
            <a
              href={workshopWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-whatsapp px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-whatsapp-hover"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Escribir por WhatsApp
            </a>
          </div>
        ) : (
          <>
            {garments.length > 1 ? (
              <div
                aria-label={`Filtrar prendas de ${workshop.name}`}
                className="mt-8 rounded-2xl border border-border-warm bg-linen/70 p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={resetFilters}
                      aria-pressed={!hasActiveFilters}
                      className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        !hasActiveFilters
                          ? "border-crimson bg-crimson text-white shadow-xs"
                          : "border-border-warm bg-white text-ink hover:border-gold"
                      }`}
                    >
                      Todas ({garments.length})
                    </button>

                    {readyCount > 0 ? (
                      <button
                        type="button"
                        onClick={() => setReadyOnly((prev) => !prev)}
                        aria-pressed={readyOnly}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                          readyOnly
                            ? "border-whatsapp bg-whatsapp text-white shadow-xs"
                            : "border-border-warm bg-white text-ink hover:border-whatsapp/50"
                        }`}
                      >
                        <CheckCircle2
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        <span>Entrega inmediata ({readyCount})</span>
                      </button>
                    ) : null}
                  </div>

                  {hasActiveFilters ? (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-crimson transition-colors hover:text-crimson-dark"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Limpiar filtros</span>
                    </button>
                  ) : null}
                </div>

                <div className="mt-4 flex flex-col gap-3 border-t border-border-warm pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6 sm:gap-y-3">
                  {availableSizes.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 text-xs font-semibold tracking-wide text-ink-muted uppercase">
                        Talla:
                      </span>
                      {availableSizes.map((size) => {
                        const isActive = selectedSize === size;
                        return (
                          <button
                            key={size}
                            type="button"
                            onClick={() =>
                              setSelectedSize((prev) =>
                                prev === size ? null : size,
                              )
                            }
                            aria-pressed={isActive}
                            className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                              isActive
                                ? "border-crimson bg-crimson text-white"
                                : "border-border-warm bg-white text-ink hover:border-gold"
                            }`}
                          >
                            {size}
                          </button>
                        );
                      })}
                    </div>
                  ) : null}

                  {availableColors.length > 1 ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 text-xs font-semibold tracking-wide text-ink-muted uppercase">
                        Color:
                      </span>
                      {availableColors.map((color) => {
                        const isActive = selectedColor === color.name;
                        return (
                          <button
                            key={color.name}
                            type="button"
                            onClick={() =>
                              setSelectedColor((prev) =>
                                prev === color.name ? null : color.name,
                              )
                            }
                            aria-pressed={isActive}
                            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                              isActive
                                ? "border-crimson bg-crimson text-white"
                                : "border-border-warm bg-white text-ink hover:border-gold"
                            }`}
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-full border border-black/15"
                              style={{ backgroundColor: color.hex }}
                              aria-hidden="true"
                            />
                            <span>{color.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}

            {filteredGarments.length === 0 ? (
              <div className="mt-8 rounded-3xl border border-border-warm bg-linen p-10 text-center">
                <p className="font-display text-2xl font-semibold text-ink">
                  No hay prendas con esa combinación de filtros
                </p>
                <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
                  Prueba limpiando los filtros o escribe a {workshop.masterName}{" "}
                  para consultar confección en otra talla o color.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full bg-crimson px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-crimson-dark"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Ver todas las prendas</span>
                </button>
              </div>
            ) : (
              <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredGarments.map((garment) => {
                  const isFavorite = favoriteSet.has(garment.id);
                  const garmentWhatsappUrl = buildGarmentInquiryUrl(
                    garment,
                    workshop,
                  );

                  return (
                    <article
                      key={garment.id}
                      className="group flex flex-col overflow-hidden rounded-3xl border border-border-warm bg-white shadow-xs transition-shadow hover:shadow-md"
                    >
                      <div className="relative aspect-[4/5] overflow-hidden border-b border-border-warm bg-white p-5">
                        <button
                          type="button"
                          onClick={() => setSelectedGarmentId(garment.id)}
                          aria-label={`Ver detalle de ${garment.title}`}
                          className="flex h-full w-full cursor-pointer items-center justify-center rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-crimson"
                        >
                          <img
                            src={garment.image}
                            alt={garment.title}
                            loading="lazy"
                            className="h-full w-full object-contain mix-blend-multiply transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        </button>

                        <div className="pointer-events-none absolute top-3.5 left-3.5 flex flex-wrap gap-1.5">
                          <span className="rounded-full border border-border-warm bg-linen/95 px-3 py-1 text-[11px] font-semibold text-ink shadow-xs">
                            {garment.readyToShip
                              ? "Entrega inmediata"
                              : `En ${garment.turnaroundDays} días`}
                          </span>
                          {garment.source === "telegram" ? (
                            <span className="rounded-full bg-crimson px-3 py-1 text-[11px] font-semibold text-white shadow-xs">
                              Nuevo · Telegram
                            </span>
                          ) : null}
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleFavorite(garment.id)}
                          aria-label={
                            isFavorite
                              ? `Quitar ${garment.title} de guardados`
                              : `Guardar ${garment.title} en favoritos`
                          }
                          aria-pressed={isFavorite}
                          className="absolute top-3.5 right-3.5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-border-warm bg-white/95 text-ink shadow-xs transition-colors hover:border-crimson/40"
                        >
                          <Heart
                            className={`h-4 w-4 transition-colors ${
                              isFavorite
                                ? "fill-crimson text-crimson"
                                : "text-ink-muted"
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-5">
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <h3 className="font-display text-2xl leading-snug font-semibold text-ink">
                              {garment.title}
                            </h3>
                            <span className="shrink-0 pt-0.5 text-sm font-bold text-crimson">
                              {garment.priceLabel}
                            </span>
                          </div>

                          <div className="mt-2.5 flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-border-warm bg-linen px-2.5 py-0.5 text-[11px] font-medium text-ink">
                              <span
                                className="h-2.5 w-2.5 rounded-full border border-black/15"
                                style={{ backgroundColor: garment.colorHex }}
                                aria-hidden="true"
                              />
                              {garment.color}
                            </span>
                            {garment.sizes.map((size) => (
                              <span
                                key={size}
                                className="rounded-full border border-border-warm bg-white px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted"
                              >
                                {size}
                              </span>
                            ))}
                          </div>

                          <p className="mt-3 text-xs font-medium text-ink-muted">
                            {garment.fabric} · {garment.technique}
                          </p>

                          <p className="mt-3 border-t border-border-warm pt-3 text-xs leading-relaxed text-ink-muted">
                            {garment.detailNote}
                          </p>
                        </div>

                        <div className="mt-5 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedGarmentId(garment.id)}
                            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-border-warm bg-linen px-4 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-gold hover:bg-linen-deep"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Ver detalle</span>
                          </button>

                          <a
                            href={garmentWhatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-whatsapp px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-whatsapp-hover"
                          >
                            <MessageCircle
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>Cotizar por WhatsApp</span>
                          </a>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}

        <div className="mt-12 flex justify-center border-t border-border-warm pt-10">
          <Link
            href="/perchero"
            className="inline-flex items-center gap-2 rounded-full border border-border-warm bg-linen px-6 py-3 text-sm font-semibold text-ink transition-colors hover:border-crimson hover:text-crimson"
          >
            <span>Explorar prendas de otros talleres en El Perchero</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <GarmentDetailModal
        garment={selectedGarment}
        garments={modalGarments}
        isFavorite={
          selectedGarment ? favoriteSet.has(selectedGarment.id) : false
        }
        onClose={() => setSelectedGarmentId(null)}
        onSelectGarment={(garmentId) => setSelectedGarmentId(garmentId)}
        onToggleFavorite={toggleFavorite}
      />
    </section>
  );
}
