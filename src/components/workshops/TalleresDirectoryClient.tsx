"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Clock,
  MapPin,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import { WorkshopFan } from "@/components/workshops/WorkshopFan";
import { CRAFT_MAP, SEED_WORKSHOPS } from "@/data/catalog";
import { buildWorkshopInquiryUrl } from "@/lib/whatsapp";
import type { CraftId, Garment } from "@/types/domain";

interface TalleresDirectoryClientProps {
  garments: Garment[];
}

type CraftFilter = "all" | CraftId;

const CRAFT_FILTER_PILLS: ReadonlyArray<{ id: CraftFilter; label: string }> = [
  { id: "all", label: `Todos (${SEED_WORKSHOPS.length})` },
  { id: "bordado", label: "Bordado y Deshilado" },
  { id: "medida", label: "Modistería a Medida" },
  { id: "lotes", label: "Confección por Lotes" },
  { id: "arreglos", label: "Arreglos" },
];

export function TalleresDirectoryClient({
  garments,
}: TalleresDirectoryClientProps) {
  const [activeCraft, setActiveCraft] = useState<CraftFilter>("all");

  const garmentsByWorkshop = useMemo(() => {
    const grouped = new Map<string, Garment[]>();
    for (const garment of garments) {
      const existing = grouped.get(garment.workshopSlug);
      if (existing) {
        existing.push(garment);
      } else {
        grouped.set(garment.workshopSlug, [garment]);
      }
    }
    return grouped;
  }, [garments]);

  const filteredWorkshops = useMemo(() => {
    if (activeCraft === "all") {
      return SEED_WORKSHOPS;
    }
    return SEED_WORKSHOPS.filter((workshop) =>
      workshop.craftIds.includes(activeCraft),
    );
  }, [activeCraft]);

  return (
    <main className="min-h-screen bg-gallery pt-28 text-ink sm:pt-32">
      <div className="[&>section]:pt-4 [&>section]:pb-12 [&>section]:sm:pt-6 [&>section]:sm:pb-16">
        <WorkshopFan garments={garments} />
      </div>

      <section
        aria-labelledby="directorio-oficios-heading"
        className="border-t border-border-warm bg-linen/55 pt-12 pb-20 sm:pt-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-[0.2em] text-crimson uppercase">
                Directorio verificado · Cartago
              </p>
              <h1
                id="directorio-oficios-heading"
                className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
              >
                Explora por oficio y descubre sus prendas
              </h1>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-ink-muted">
              Cada taller publica sus piezas reales desde Cartago. Entra al perfil de tu costurera para ver su perchero completo o escríbele directo.
            </p>
          </div>

          <div
            role="group"
            aria-label="Filtrar talleres por oficio"
            className="mt-7 flex flex-wrap items-center gap-2.5"
          >
            {CRAFT_FILTER_PILLS.map((pill) => {
              const isActive = activeCraft === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setActiveCraft(pill.id)}
                  aria-pressed={isActive}
                  className={`cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                    isActive
                      ? "border-crimson bg-crimson text-white shadow-xs"
                      : "border-border-warm bg-white text-ink hover:border-gold"
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            {filteredWorkshops.map((workshop) => {
              const workshopGarments =
                garmentsByWorkshop.get(workshop.slug) ?? [];
              const workshopHref = `/talleres/${workshop.slug}`;
              const whatsappHref = buildWorkshopInquiryUrl(workshop);

              return (
                <article
                  key={workshop.id}
                  className="flex flex-col justify-between overflow-hidden rounded-3xl border border-border-warm bg-white p-5 shadow-xs transition-shadow hover:shadow-md sm:p-6"
                >
                  <div>
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                      <Link
                        href={workshopHref}
                        className="group relative h-28 w-24 shrink-0 overflow-hidden rounded-2xl ring-1 ring-black/8 sm:h-32 sm:w-28"
                        style={{ backgroundColor: workshop.cardColor }}
                      >
                        <img
                          src={workshop.portraitImage}
                          alt={`${workshop.masterName} de ${workshop.name}`}
                          loading="lazy"
                          className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                        />
                      </Link>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full border border-whatsapp/25 bg-linen px-2.5 py-0.5 text-[11px] font-semibold text-whatsapp">
                            <BadgeCheck
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Taller verificado
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                            <Sparkles
                              className="h-3.5 w-3.5 text-gold"
                              aria-hidden="true"
                            />
                            {workshop.yearsExperience} años de oficio
                          </span>
                        </div>

                        <Link
                          href={workshopHref}
                          className="mt-2 block transition-colors hover:text-crimson"
                        >
                          <h2 className="font-display text-2xl leading-tight font-semibold text-ink sm:text-[1.7rem]">
                            {workshop.name}
                          </h2>
                        </Link>
                        <p className="mt-0.5 text-sm font-semibold text-crimson">
                          {workshop.masterName}
                        </p>

                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
                          <span className="inline-flex items-center gap-1">
                            <MapPin
                              className="h-3.5 w-3.5 text-gold"
                              aria-hidden="true"
                            />
                            Barrio {workshop.neighborhood}, {workshop.city}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock
                              className="h-3.5 w-3.5 text-gold"
                              aria-hidden="true"
                            />
                            {workshop.turnaroundNote}
                          </span>
                        </div>
                      </div>
                    </div>

                    <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-ink-muted">
                      {workshop.bio}
                    </p>

                    <div className="mt-3.5 flex flex-wrap gap-1.5">
                      {workshop.craftIds.map((craftId) => {
                        const craft = CRAFT_MAP.get(craftId);
                        return (
                          <span
                            key={craftId}
                            className="rounded-full bg-crimson/10 px-3 py-1 text-[11px] font-semibold text-crimson"
                          >
                            {craft?.name ?? craftId}
                          </span>
                        );
                      })}
                      {workshop.specialties.slice(0, 2).map((specialty) => (
                        <span
                          key={specialty}
                          className="rounded-full border border-border-warm bg-linen px-3 py-1 text-[11px] font-medium text-ink-muted"
                        >
                          {specialty}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 border-t border-border-warm pt-4">
                    <p className="text-xs font-semibold tracking-wide text-ink">
                      Prendas de {workshop.masterName} (
                      {workshopGarments.length})
                    </p>

                    {workshopGarments.length > 0 ? (
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        {workshopGarments.slice(0, 4).map((garment) => (
                          <Link
                            key={garment.id}
                            href={workshopHref}
                            title={`${garment.title} · ${garment.priceLabel}`}
                            className="group/thumb flex items-center gap-2 rounded-full border border-border-warm bg-white py-1 pr-3 pl-1.5 transition-colors hover:border-crimson/40"
                          >
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white">
                              <img
                                src={garment.image}
                                alt={garment.title}
                                loading="lazy"
                                className="h-7 w-7 object-contain mix-blend-multiply transition-transform duration-200 group-hover/thumb:scale-105"
                              />
                            </span>
                            <span className="max-w-[130px] truncate text-xs font-medium text-ink">
                              {garment.title}
                            </span>
                          </Link>
                        ))}
                        {workshopGarments.length > 4 ? (
                          <Link
                            href={workshopHref}
                            className="rounded-full border border-border-warm bg-linen px-3 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:border-gold hover:text-ink"
                          >
                            +{workshopGarments.length - 4} más
                          </Link>
                        ) : null}
                      </div>
                    ) : (
                      <p className="mt-1.5 text-xs text-ink-muted">
                        Disponible para confección y encargos personalizados.
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap items-center gap-2.5">
                      <Link
                        href={workshopHref}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-crimson px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-crimson-dark sm:flex-none sm:px-5"
                      >
                        <span>
                          {workshopGarments.length === 1
                            ? "Ver su 1 prenda"
                            : `Ver sus ${workshopGarments.length} prendas`}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>

                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 rounded-full bg-whatsapp px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-whatsapp-hover"
                      >
                        <MessageCircle
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}
