"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import { FourCraftsGrid } from "@/components/crafts/FourCraftsGrid";
import { CRAFT_MAP, SEED_WORKSHOPS, WORKSHOP_MAP } from "@/data/catalog";
import { getGarmentStockInfo } from "@/lib/stock";
import { useHydratedReducedMotion } from "@/lib/useHydratedReducedMotion";
import { buildGarmentInquiryUrl } from "@/lib/whatsapp";
import type { CraftId, Garment } from "@/types/domain";

interface OficiosExperienceClientProps {
  garments: Garment[];
  initialCraft?: CraftId;
}

export function OficiosExperienceClient({
  garments,
  initialCraft = "bordado",
}: OficiosExperienceClientProps) {
  const prefersReducedMotion = useHydratedReducedMotion();
  const [selectedCraft, setSelectedCraft] = useState<CraftId>(initialCraft);
  const [highlightPulse, setHighlightPulse] = useState(false);
  const spotlightCardRef = useRef<HTMLDivElement | null>(null);
  const pulseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setSelectedCraft(initialCraft);
  }, [initialCraft]);

  useEffect(() => {
    return () => {
      if (pulseTimerRef.current !== null) {
        window.clearTimeout(pulseTimerRef.current);
      }
    };
  }, []);

  const handleSelectCraft = useCallback(
    (craft: CraftId) => {
      setSelectedCraft(craft);

      if (pulseTimerRef.current !== null) {
        window.clearTimeout(pulseTimerRef.current);
      }
      setHighlightPulse(true);
      pulseTimerRef.current = window.setTimeout(() => {
        setHighlightPulse(false);
      }, 900);

      window.requestAnimationFrame(() => {
        const card = spotlightCardRef.current;
        if (!card) return;
        card.scrollIntoView({
          behavior: prefersReducedMotion ? "auto" : "smooth",
          block: "start",
        });
        card.focus({ preventScroll: true });
      });
    },
    [prefersReducedMotion],
  );

  const craftCounts = useMemo(() => {
    const counts: Record<CraftId, number> = {
      bordado: 0,
      medida: 0,
      lotes: 0,
      arreglos: 0,
    };
    for (const garment of garments) {
      counts[garment.craftId] += 1;
    }
    return counts;
  }, [garments]);

  const activeCraftInfo = CRAFT_MAP.get(selectedCraft) ?? CRAFT_MAP.get("bordado")!;

  const matchingWorkshops = useMemo(
    () =>
      SEED_WORKSHOPS.filter((workshop) =>
        workshop.craftIds.includes(activeCraftInfo.id),
      ),
    [activeCraftInfo.id],
  );

  const sampleGarments = useMemo(
    () =>
      garments
        .filter((garment) => garment.craftId === activeCraftInfo.id)
        .slice(0, 3),
    [garments, activeCraftInfo.id],
  );

  return (
    <main className="min-h-screen bg-gallery pt-28 pb-20 sm:pt-32 sm:pb-24">
      <div className="[&>section]:py-0">
        <FourCraftsGrid
          activeCraft={selectedCraft}
          counts={craftCounts}
          onSelectCraft={handleSelectCraft}
        />
      </div>

      <section
        aria-labelledby="oficio-spotlight-heading"
        className="mt-12 px-5 sm:mt-16 sm:px-8 lg:px-12"
      >
        <div
          id="oficio-spotlight-card"
          ref={spotlightCardRef}
          tabIndex={-1}
          data-testid="oficio-spotlight-card"
          data-active-craft={activeCraftInfo.id}
          className={`mx-auto max-w-7xl scroll-mt-28 rounded-3xl border bg-linen p-6 transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-crimson focus-visible:ring-offset-4 sm:scroll-mt-32 sm:p-10 ${
            highlightPulse
              ? "border-crimson/60 shadow-[0_18px_40px_-20px_rgba(124,34,48,0.35)] ring-2 ring-crimson/20"
              : "border-border-warm"
          }`}
        >
          {/* Spotlight Header */}
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gallery px-3.5 py-1 text-xs font-semibold tracking-[0.14em] text-crimson uppercase">
                <Sparkles className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                <span>{activeCraftInfo.badge}</span>
              </div>

              <h2
                id="oficio-spotlight-heading"
                className="mt-3 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl"
              >
                {activeCraftInfo.name}
              </h2>

              <p className="mt-3 text-base leading-relaxed text-ink-muted">
                {activeCraftInfo.description}
              </p>
            </div>

            <Link
              href={`/perchero?oficio=${activeCraftInfo.id}`}
              className="group inline-flex shrink-0 items-center justify-center gap-2.5 rounded-full bg-crimson px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-crimson-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-crimson"
            >
              <span>
                Ver todas las prendas de {activeCraftInfo.shortName} en El Perchero
              </span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>

          {/* Two Columns: Verified Workshops + Sample Garments */}
          <div className="mt-8 grid grid-cols-1 gap-8 border-t border-border-warm pt-8 lg:grid-cols-12 lg:gap-10">
            {/* Left Column — Talleres verificados en este oficio */}
            <div className="lg:col-span-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-xs font-semibold tracking-[0.18em] text-ink uppercase">
                  Talleres verificados en este oficio
                </h3>
                <span className="rounded-full bg-gallery px-2.5 py-0.5 text-xs font-medium text-ink-muted">
                  {matchingWorkshops.length}{" "}
                  {matchingWorkshops.length === 1 ? "taller" : "talleres"}
                </span>
              </div>

              <ul className="mt-4 flex flex-col gap-3.5">
                {matchingWorkshops.map((workshop) => (
                  <li key={workshop.id}>
                    <Link
                      href={`/talleres/${workshop.slug}`}
                      className="group flex items-center gap-4 rounded-2xl border border-border-warm bg-gallery p-3.5 transition-all hover:border-gold hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-crimson"
                    >
                      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-linen">
                        <Image
                          src={workshop.portraitImage}
                          alt={`${workshop.name} — ${workshop.masterName}`}
                          fill
                          sizes="64px"
                          className="object-cover object-center transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-bold text-ink transition-colors group-hover:text-crimson">
                            {workshop.name}
                          </span>
                          {workshop.verified ? (
                            <CheckCircle2
                              className="h-4 w-4 shrink-0 text-whatsapp"
                              aria-label="Taller verificado"
                            />
                          ) : null}
                        </div>

                        <p className="truncate text-xs font-medium text-ink-muted">
                          {workshop.masterName}
                        </p>

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                          <span className="inline-flex items-center gap-1">
                            <MapPin
                              className="h-3 w-3 text-gold"
                              aria-hidden="true"
                            />
                            {workshop.neighborhood}
                          </span>
                          <span>·</span>
                          <span>{workshop.yearsExperience} años de oficio</span>
                        </div>
                      </div>

                      <ArrowRight
                        className="h-4 w-4 shrink-0 text-ink-muted transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-crimson"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Right Column — Muestra de prendas de este oficio */}
            <div className="lg:col-span-7">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-xs font-semibold tracking-[0.18em] text-ink uppercase">
                  Muestra de prendas de este oficio
                </h3>
                <Link
                  href={`/perchero?oficio=${activeCraftInfo.id}`}
                  className="text-xs font-semibold text-crimson transition-colors hover:text-crimson-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-crimson"
                >
                  Ver todas ({craftCounts[activeCraftInfo.id]})
                </Link>
              </div>

              {sampleGarments.length === 0 ? (
                <div className="mt-4 rounded-2xl border border-dashed border-border-warm bg-gallery p-8 text-center">
                  <p className="text-sm text-ink-muted">
                    Aún no hay prendas publicadas en este oficio.
                  </p>
                  <Link
                    href="/perchero"
                    className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-crimson hover:text-crimson-dark"
                  >
                    <span>Explorar todo El Perchero</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {sampleGarments.map((garment) => {
                    const workshop = WORKSHOP_MAP.get(garment.workshopSlug);
                    const stockInfo = getGarmentStockInfo(garment);
                    const whatsappUrl = workshop
                      ? buildGarmentInquiryUrl(garment, workshop)
                      : null;

                    return (
                      <article
                        key={garment.id}
                        className="flex flex-col overflow-hidden rounded-2xl border border-border-warm bg-gallery"
                      >
                        <div className="relative aspect-[4/5] w-full overflow-hidden bg-gallery p-3">
                          <span
                            data-testid={`oficio-garment-stock-${garment.id}`}
                            data-stock-count={stockInfo.count}
                            className={`absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold shadow-2xs ${stockInfo.badgeClassName}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${stockInfo.dotClassName}`}
                              aria-hidden="true"
                            />
                            {stockInfo.shortLabel}
                          </span>
                          <Image
                            src={garment.image}
                            alt={garment.title}
                            fill
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 33vw, 240px"
                            className="object-contain p-3 mix-blend-multiply"
                          />
                        </div>

                        <div className="flex flex-1 flex-col border-t border-border-warm/80 p-4">
                          <h4 className="line-clamp-2 text-sm font-semibold leading-snug text-ink">
                            {garment.title}
                          </h4>

                          <p className="mt-1.5 text-sm font-bold text-crimson">
                            {garment.priceLabel}
                          </p>

                          <div className="mt-2.5 flex items-center gap-2 text-xs text-ink-muted">
                            <span
                              className="h-3 w-3 shrink-0 rounded-full border border-ink/15"
                              style={{ backgroundColor: garment.colorHex }}
                              title={garment.color}
                              aria-hidden="true"
                            />
                            <span className="truncate">{garment.color}</span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">
                              {garment.sizes.join(", ")}
                            </span>
                          </div>

                          <div className="mt-4 flex flex-col gap-2 pt-1">
                            {whatsappUrl ? (
                              <a
                                href={whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-whatsapp px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-whatsapp-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-whatsapp"
                              >
                                <MessageCircle
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>Cotizar por WhatsApp</span>
                              </a>
                            ) : null}

                            <Link
                              href={`/perchero?oficio=${activeCraftInfo.id}`}
                              className="inline-flex w-full items-center justify-center gap-1 rounded-full border border-border-warm bg-linen px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-gold hover:text-crimson focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-crimson"
                            >
                              <span>Ver en El Perchero</span>
                              <ArrowRight
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                            </Link>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
