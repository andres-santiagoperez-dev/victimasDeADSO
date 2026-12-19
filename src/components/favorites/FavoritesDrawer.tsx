"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, MessageCircle, X } from "lucide-react";
import { SEED_WORKSHOPS } from "@/data/catalog";
import { EDITORIAL_EASE, resolveTransition } from "@/lib/motion";
import { getGarmentStockInfo } from "@/lib/stock";
import { useHydratedReducedMotion } from "@/lib/useHydratedReducedMotion";
import { buildGarmentInquiryUrl } from "@/lib/whatsapp";
import type { Garment, Workshop } from "@/types/domain";

export interface FavoritesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  garments: Garment[];
  favoriteIds: string[];
  onRemoveFavorite: (garmentId: string) => void;
  workshops?: Workshop[];
}

export function FavoritesDrawer({
  isOpen,
  onClose,
  garments,
  favoriteIds,
  onRemoveFavorite,
  workshops = SEED_WORKSHOPS,
}: FavoritesDrawerProps) {
  const prefersReducedMotion = useHydratedReducedMotion();

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const favoriteSet = new Set(favoriteIds);
  const workshopMap = new Map<string, Workshop>(
    workshops.map((workshop) => [workshop.slug, workshop]),
  );
  const savedGarments = garments.filter((garment) =>
    favoriteSet.has(garment.id),
  );

  return (
    <AnimatePresence>
      {isOpen ? (
        <div
          className="fixed inset-0 z-[70] flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="favorites-drawer-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-ink/40 backdrop-blur-[2px]"
            aria-hidden="true"
          />

          <motion.aside
            data-testid="favorites-drawer"
            initial={prefersReducedMotion ? { opacity: 1 } : { x: "100%" }}
            animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
            transition={{
              duration: prefersReducedMotion ? 0 : 0.26,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-border-warm bg-gallery shadow-2xl"
          >
            <header className="flex items-center justify-between border-b border-border-warm bg-linen px-5 py-4 sm:px-6">
              <div>
                <h2
                  id="favorites-drawer-title"
                  className="font-display text-2xl font-semibold text-ink"
                >
                  Prendas guardadas
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {savedGarments.length === 0
                    ? "Tu selección personal para cotizar directo"
                    : savedGarments.length === 1
                      ? "1 prenda lista para preguntar por WhatsApp"
                      : `${savedGarments.length} prendas listas para preguntar por WhatsApp`}
                </p>
              </div>

              <button
                type="button"
                data-testid="favorites-drawer-close"
                onClick={onClose}
                aria-label="Cerrar prendas guardadas"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border-warm bg-gallery text-ink transition-colors hover:bg-linen-deep"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
              {savedGarments.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-linen text-crimson">
                    <Heart className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 font-display text-2xl font-semibold text-ink">
                    Aún no has guardado prendas
                  </h3>
                  <p className="mt-2 max-w-xs text-sm leading-relaxed text-ink-muted">
                    Toca el corazón en cualquier pieza del perchero para reunir tus favoritas y escribirle al taller cuando estés lista.
                  </p>
                  <Link
                    href="/perchero"
                    onClick={onClose}
                    className="mt-6 inline-flex items-center justify-center rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-crimson"
                  >
                    Explorar el perchero
                  </Link>
                </div>
              ) : (
                <ul className="space-y-4">
                  <AnimatePresence mode="popLayout">
                    {savedGarments.map((garment) => {
                      const workshop = workshopMap.get(garment.workshopSlug);
                      const stockInfo = getGarmentStockInfo(garment);
                      const whatsappHref = workshop
                        ? buildGarmentInquiryUrl(garment, workshop)
                        : null;

                      return (
                        <motion.li
                          key={garment.id}
                          data-testid={`favorites-item-${garment.id}`}
                          layout={!prefersReducedMotion}
                          initial={
                            prefersReducedMotion
                              ? false
                              : { opacity: 0, x: 16 }
                          }
                          animate={{ opacity: 1, x: 0 }}
                          exit={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, x: 24, scale: 0.96 }
                          }
                          transition={resolveTransition(prefersReducedMotion, {
                            duration: 0.22,
                            ease: EDITORIAL_EASE,
                          })}
                          className="flex gap-4 rounded-2xl border border-border-warm bg-linen/60 p-3.5"
                        >
                          <div className="flex h-24 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border-warm/70 bg-gallery p-1.5">
                            <img
                              src={garment.image}
                              alt={garment.title}
                              className="h-full w-full object-contain mix-blend-multiply"
                            />
                          </div>

                          <div className="flex min-w-0 flex-1 flex-col justify-between">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <h3 className="truncate text-sm font-semibold text-ink">
                                  {garment.title}
                                </h3>
                                <p className="mt-0.5 text-xs font-medium text-crimson">
                                  {garment.priceLabel}
                                </p>
                                {workshop ? (
                                  <p className="mt-0.5 truncate text-xs text-ink-muted">
                                    {workshop.name} · {workshop.neighborhood}
                                  </p>
                                ) : null}
                                <span
                                  data-testid={`favorites-stock-${garment.id}`}
                                  className={`mt-1.5 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${stockInfo.badgeClassName}`}
                                >
                                  <span
                                    className={`h-1.5 w-1.5 rounded-full ${stockInfo.dotClassName}`}
                                    aria-hidden="true"
                                  />
                                  {stockInfo.shortLabel}
                                </span>
                              </div>

                              <button
                                type="button"
                                data-testid={`favorites-remove-${garment.id}`}
                                onClick={() => onRemoveFavorite(garment.id)}
                                aria-label={`Quitar ${garment.title} de guardadas`}
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gallery text-crimson transition-colors hover:bg-linen-deep"
                              >
                                <Heart
                                  className="h-4 w-4 fill-crimson"
                                  aria-hidden="true"
                                />
                              </button>
                            </div>

                            {whatsappHref ? (
                              <a
                                href={whatsappHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-whatsapp px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-whatsapp-hover"
                              >
                                <MessageCircle
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                Cotizar por WhatsApp
                              </a>
                            ) : null}
                          </div>
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                </ul>
              )}
            </div>
          </motion.aside>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
