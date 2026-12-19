"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { useHydratedReducedMotion } from "@/lib/useHydratedReducedMotion";
import { ArrowRight, ArrowUpRight } from "lucide-react";

const MARQUEE_PHRASES = [
  "BORDADO Y DESHILADO",
  "MODISTERÍA A MEDIDA",
  "CONFECCIÓN POR LOTES",
  "ARREGLOS EXPRESS",
  "CIERRE DIRECTO POR WHATSAPP",
  "PUBLICACIÓN DESDE TELEGRAM",
  "CARTAGO",
] as const;

function MarqueeSequence({ hidden = false }: { hidden?: boolean }) {
  return (
    <div
      aria-hidden={hidden || undefined}
      className="flex shrink-0 items-center gap-6 pr-6"
    >
      {MARQUEE_PHRASES.map((phrase) => (
        <span
          key={phrase}
          className="inline-flex items-center gap-6 whitespace-nowrap text-[11px] font-semibold tracking-[0.22em] text-gold uppercase sm:text-xs"
        >
          <span>{phrase}</span>
          <span className="text-[10px] text-gold/80" aria-hidden="true">
            ♦
          </span>
        </span>
      ))}
    </div>
  );
}

export function HeroShowcase() {
  const prefersReducedMotion = useHydratedReducedMotion();

  return (
    <section
      id="inicio"
      className="relative flex min-h-[88vh] flex-col justify-end overflow-hidden bg-[#1A100D] lg:max-h-[900px]"
    >
      <Image
        src="/images/hero-atelier.jpg"
        alt="Taller de modistería y bordado artesanal en Cartago con maniquíes y bastidores iluminados"
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
      />

      {/* Editorial scrim: protects lower-left copy while keeping sunlit mannequins bright on the right */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#1A100D]/85 via-[#1A100D]/40 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#1A100D]/45 to-transparent"
      />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-5 pt-28 pb-12 sm:px-8 sm:pt-36 sm:pb-16 lg:px-12">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-2xl"
        >
          <div className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-[#1A100D]/65 px-3.5 py-1.5 backdrop-blur-sm">
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold"
              aria-hidden="true"
            />
            <span className="text-[10px] font-semibold tracking-[0.2em] text-white/90 uppercase sm:text-[11px]">
              CARTAGO · BORDADO · MODISTERÍA · CONFECCIÓN
            </span>
          </div>

          <h1 className="mt-5 max-w-2xl text-4xl font-bold tracking-tight text-white sm:text-6xl lg:text-7xl">
            Hecho a mano en Cartago.
          </h1>

          <p className="mt-4 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
            Directorio vivo de costureras y talleres verificados. Descubre
            prendas reales y cotiza directo por WhatsApp.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <Link
              href="/perchero"
              className="group inline-flex items-center gap-3 rounded-full bg-crimson py-2 pr-2 pl-5 text-sm font-semibold text-white shadow-md transition-colors hover:bg-crimson-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            >
              <span>Explorar el perchero</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-crimson transition-transform duration-200 group-hover:translate-x-0.5">
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </Link>

            <Link
              href="/talleres"
              className="group inline-flex items-center gap-3 rounded-full bg-white py-2 pr-2 pl-5 text-sm font-semibold text-ink shadow-md transition-colors hover:bg-linen focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            >
              <span>Conocer talleres</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-white transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </Link>
          </div>
        </motion.div>
      </div>

      <div
        aria-label="Oficios y canales de Hilván Cartago"
        className="group relative z-10 w-full overflow-hidden border-t border-gold/25 bg-crimson-dark py-3"
      >
        <div className="flex w-max animate-hilvan-marquee group-hover:[animation-play-state:paused]">
          <MarqueeSequence />
          <MarqueeSequence hidden />
        </div>
      </div>
    </section>
  );
}
