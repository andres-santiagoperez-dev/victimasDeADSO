import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { HeroShowcase } from "@/components/hero/HeroShowcase";
import { SEED_WORKSHOPS, WORKSHOP_MAP } from "@/data/catalog";
import { getAllGarments } from "@/lib/catalog-store";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const garments = await getAllGarments();
  const featuredGarments = garments.slice(0, 4);

  const editorialPillars = [
    {
      href: "/oficios" as const,
      title: "Los 4 Oficios",
      meta: "Bordado · A medida · Lotes · Arreglos",
      description:
        "Recorre las especialidades textiles de Cartago: desde el deshilado en lino hasta la modistería, la maquila por lotes y los arreglos finos.",
      cta: "Explorar oficios",
      image: "/images/crafts/bordado.jpg",
      imageAlt: "Manos trabajando bordado y deshilado tradicional en bastidor",
      studioPhoto: false,
    },
    {
      href: "/perchero" as const,
      title: "El Perchero Vivo",
      meta: `${garments.length} ${garments.length === 1 ? "prenda disponible" : "prendas disponibles"}`,
      description:
        "Filtra piezas reales por talla, color y oficio. Cada prenda muestra tiempos de entrega y enlace directo para cotizar con quien la confecciona.",
      cta: "Abrir el perchero",
      image: "/images/garments/blusa-deshilada.jpg",
      imageAlt: "Blusa blanca deshilada a mano fotografiada sobre fondo blanco",
      studioPhoto: true,
    },
    {
      href: "/talleres" as const,
      title: "Talleres Verificados",
      meta: `${SEED_WORKSHOPS.length} costureras en Cartago`,
      description:
        "Visita el perfil de cada taller, conoce su barrio y trayectoria, y conversa directo por WhatsApp sin intermediarios ni carritos.",
      cta: "Ver costureras",
      image: "/images/workshops/taller-martha.jpg",
      imageAlt: "Maestra costurera verificada en su taller en Cartago",
      studioPhoto: false,
    },
  ];

  return (
    <main className="bg-gallery text-ink">
      <HeroShowcase />

      {/* Section 2 — Explora la vitrina viva (3-Pillar Editorial Portal) */}
      <section
        aria-labelledby="portal-heading"
        className="bg-gallery py-20 sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-3">
                <span className="h-px w-8 bg-gold" aria-hidden="true" />
                <span className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">
                  Vitrina por rutas
                </span>
              </div>
              <h2
                id="portal-heading"
                className="mt-3 font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl"
              >
                Explora la vitrina viva
              </h2>
            </div>

            <p className="max-w-md text-sm leading-relaxed text-ink-muted sm:text-base">
              Elige por dónde entrar: conoce los oficios locales, busca prendas
              en el perchero o habla directo con un taller verificado.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {editorialPillars.map((pillar) => (
              <Link
                key={pillar.href}
                href={pillar.href}
                className="group flex flex-col overflow-hidden rounded-3xl border border-border-warm bg-linen transition-all duration-300 hover:border-gold hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-crimson"
              >
                <div
                  className={`relative aspect-[4/3] w-full overflow-hidden ${
                    pillar.studioPhoto ? "bg-gallery" : "bg-linen-deep"
                  }`}
                >
                  <Image
                    src={pillar.image}
                    alt={pillar.imageAlt}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className={
                      pillar.studioPhoto
                        ? "object-contain p-5 mix-blend-multiply transition-transform duration-500 group-hover:scale-105"
                        : "object-cover object-center transition-transform duration-500 group-hover:scale-105"
                    }
                  />
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <span className="text-xs font-semibold tracking-[0.14em] text-crimson uppercase">
                    {pillar.meta}
                  </span>

                  <h3 className="mt-2 font-display text-2xl font-bold text-ink transition-colors group-hover:text-crimson">
                    {pillar.title}
                  </h3>

                  <p className="mt-2.5 flex-1 text-sm leading-relaxed text-ink-muted">
                    {pillar.description}
                  </p>

                  <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-ink transition-colors group-hover:text-crimson">
                    <span>{pillar.cta}</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3 — Piezas destacadas de hoy */}
      <section
        aria-labelledby="featured-garments-heading"
        className="border-t border-border-warm bg-linen py-16 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">
                Recién colgadas
              </p>
              <h2
                id="featured-garments-heading"
                className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl"
              >
                Piezas destacadas de hoy
              </h2>
            </div>

            <Link
              href="/perchero"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-crimson transition-colors hover:text-crimson-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-crimson"
            >
              <span>Ver todas en El Perchero</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featuredGarments.map((garment) => {
              const workshop = WORKSHOP_MAP.get(garment.workshopSlug);

              return (
                <article
                  key={garment.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-border-warm bg-gallery"
                >
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-gallery p-4">
                    <Image
                      src={garment.image}
                      alt={garment.title}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-contain p-4 mix-blend-multiply"
                    />
                  </div>

                  <div className="flex flex-1 flex-col border-t border-border-warm/80 p-5">
                    <h3 className="line-clamp-2 text-base font-semibold leading-snug text-ink">
                      {garment.title}
                    </h3>

                    <p className="mt-1.5 text-sm font-bold text-crimson">
                      {garment.priceLabel}
                    </p>

                    {workshop ? (
                      <Link
                        href={`/talleres/${workshop.slug}`}
                        className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-crimson"
                      >
                        <CheckCircle2
                          className="h-3.5 w-3.5 shrink-0 text-whatsapp"
                          aria-label="Taller verificado"
                        />
                        <span className="truncate">{workshop.name}</span>
                      </Link>
                    ) : null}

                    <div className="mt-auto pt-4">
                      <Link
                        href="/perchero"
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-border-warm bg-linen px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-gold hover:text-crimson focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-crimson"
                      >
                        <span>Ver en El Perchero</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="mt-12 flex justify-center">
            <Link
              href="/perchero"
              className="group inline-flex items-center gap-2.5 rounded-full bg-crimson px-7 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-crimson-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-crimson"
            >
              <span>Ver el cúmulo completo en El Perchero</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
