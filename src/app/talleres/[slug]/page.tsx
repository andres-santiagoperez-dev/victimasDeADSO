import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  Clock,
  MapPin,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import { WorkshopGarmentsClient } from "@/components/workshops/WorkshopGarmentsClient";
import { CRAFT_MAP, SEED_WORKSHOPS, WORKSHOP_MAP } from "@/data/catalog";
import { getAllGarments } from "@/lib/catalog-store";
import { buildWorkshopInquiryUrl } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";
export const dynamicParams = true;

export function generateStaticParams() {
  return SEED_WORKSHOPS.map((workshop) => ({ slug: workshop.slug }));
}

interface WorkshopPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: WorkshopPageProps): Promise<Metadata> {
  const { slug } = await params;
  const workshop = WORKSHOP_MAP.get(slug);

  if (!workshop) {
    return {
      title: "Taller no encontrado — HILVAN · Cartago",
    };
  }

  return {
    title: `${workshop.name} (${workshop.neighborhood}) — HILVAN · Cartago`,
    description: `${workshop.bio} Escribe directo por WhatsApp a ${workshop.masterName} en ${workshop.neighborhood}, ${workshop.city}.`,
  };
}

export default async function WorkshopDetailPage({
  params,
}: WorkshopPageProps) {
  const { slug } = await params;
  const workshop = WORKSHOP_MAP.get(slug);

  if (!workshop) {
    notFound();
  }

  const allGarments = await getAllGarments();
  const workshopGarments = allGarments.filter(
    (garment) => garment.workshopSlug === workshop.slug,
  );
  const workshopWhatsappUrl = buildWorkshopInquiryUrl(workshop);

  return (
    <main className="min-h-screen bg-gallery pt-28 text-ink sm:pt-32">
      <section className="border-y border-border-warm bg-linen pt-6 pb-12 sm:pt-8 sm:pb-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav
            aria-label="Ruta de navegación del taller"
            className="mb-8 flex flex-wrap items-center gap-2.5 text-xs font-medium text-ink-muted sm:text-sm"
          >
            <Link
              href="/talleres"
              className="inline-flex items-center gap-1.5 font-semibold text-ink transition-colors hover:text-crimson"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Volver a Talleres</span>
            </Link>
            <span aria-hidden="true" className="text-border-warm">
              /
            </span>
            <Link
              href={`/perchero?taller=${workshop.slug}`}
              className="transition-colors hover:text-crimson"
            >
              Ver todo en El Perchero
            </Link>
          </nav>

          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-4">
              <div
                style={{ backgroundColor: workshop.cardColor }}
                className="relative mx-auto aspect-[3/4] max-w-sm overflow-hidden rounded-2xl shadow-lg ring-1 ring-black/8 lg:max-w-none"
              >
                <img
                  src={workshop.portraitImage}
                  alt={`${workshop.masterName} en ${workshop.name}`}
                  className="h-full w-full object-cover object-top"
                />
                {workshop.slug === "taller-martha" ? (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-5 px-4 text-center"
                  >
                    <span className="block font-condensed text-4xl leading-[0.86] font-extrabold tracking-tight text-white/95 uppercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.16)]">
                      Taller
                      <br />
                      Martha
                    </span>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="lg:col-span-8">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-whatsapp/25 bg-gallery px-3.5 py-1.5 text-xs font-semibold text-whatsapp">
                <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                <span>Taller verificado en Cartago</span>
              </div>

              <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
                {workshop.name}
              </h1>
              <p className="mt-2 text-lg font-medium text-crimson">
                {workshop.masterName}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-gold" aria-hidden="true" />
                  {workshop.neighborhood}, {workshop.city}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-gold" aria-hidden="true" />
                  {workshop.yearsExperience} años de oficio
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-gold" aria-hidden="true" />
                  {workshop.turnaroundNote}
                </span>
              </div>

              <p className="mt-6 max-w-2xl text-base leading-relaxed text-ink">
                {workshop.bio}
              </p>

              <div className="mt-6 flex flex-wrap gap-2">
                {workshop.craftIds.map((craftId) => {
                  const craft = CRAFT_MAP.get(craftId);
                  return (
                    <span
                      key={craftId}
                      className="rounded-full bg-crimson/10 px-3.5 py-1.5 text-xs font-semibold text-crimson"
                    >
                      {craft?.name ?? craftId}
                    </span>
                  );
                })}
                {workshop.specialties.map((specialty) => (
                  <span
                    key={specialty}
                    className="rounded-full border border-border-warm bg-gallery px-3.5 py-1.5 text-xs font-medium text-ink-muted"
                  >
                    {specialty}
                  </span>
                ))}
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href={workshopWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-whatsapp px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-whatsapp-hover"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Escribir por WhatsApp
                </a>
                <span className="text-xs text-ink-muted">
                  Respuesta directa con {workshop.masterName}, sin
                  intermediarios.
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <WorkshopGarmentsClient
        workshop={workshop}
        garments={workshopGarments}
      />
    </main>
  );
}
