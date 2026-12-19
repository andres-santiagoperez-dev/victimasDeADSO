"use client";

import { useRef } from "react";
import Link from "next/link";
import {
  motion,
  useMotionValue,
  useSpring,
} from "framer-motion";
import { ArrowUpRight, BadgeCheck, MessageCircle } from "lucide-react";
import { CRAFT_MAP, SEED_GARMENTS, SEED_WORKSHOPS } from "@/data/catalog";
import { useHydratedReducedMotion } from "@/lib/useHydratedReducedMotion";
import { buildWorkshopInquiryUrl } from "@/lib/whatsapp";
import type { Garment, Workshop } from "@/types/domain";

interface WorkshopFanProps {
  garments?: Garment[];
}

interface FanArcPose {
  rotate: number;
  offsetY: number;
}

const FAN_ARC_POSES: FanArcPose[] = [
  { rotate: -6, offsetY: 22 },
  { rotate: -3, offsetY: 6 },
  { rotate: 0, offsetY: 0 },
  { rotate: 3, offsetY: 6 },
  { rotate: 6, offsetY: 22 },
];

const SPRING_CONFIG = { stiffness: 260, damping: 24, mass: 0.6 };

interface WorkshopFanCardProps {
  workshop: Workshop;
  pose: FanArcPose;
  garmentCount: number;
  craftLabel: string;
  reducedMotion: boolean;
}

function WorkshopFanCard({
  workshop,
  pose,
  garmentCount,
  craftLabel,
  reducedMotion,
}: WorkshopFanCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rotateX = useSpring(rawRotateX, SPRING_CONFIG);
  const rotateY = useSpring(rawRotateY, SPRING_CONFIG);

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (reducedMotion || event.pointerType !== "mouse" || !cardRef.current) {
      return;
    }
    const rect = cardRef.current.getBoundingClientRect();
    const xRatio = (event.clientX - rect.left) / rect.width - 0.5;
    const yRatio = (event.clientY - rect.top) / rect.height - 0.5;

    rawRotateY.set(xRatio * 12);
    rawRotateX.set(-yRatio * 10);
  }

  function handlePointerLeave() {
    rawRotateX.set(0);
    rawRotateY.set(0);
  }

  const workshopHref = `/talleres/${workshop.slug}`;
  const whatsappHref = buildWorkshopInquiryUrl(workshop);
  const garmentLabel = garmentCount === 1 ? "1 prenda" : `${garmentCount} prendas`;

  return (
    <motion.div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        rotateX: reducedMotion ? 0 : rotateX,
        rotateY: reducedMotion ? 0 : rotateY,
        transformPerspective: 900,
        ["--fan-rotate" as string]: `${pose.rotate}deg`,
        ["--fan-y" as string]: `${pose.offsetY}px`,
      }}
      whileHover={reducedMotion ? undefined : { y: -10, scale: 1.02 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className="group relative w-[252px] shrink-0 snap-center sm:w-[264px] lg:w-full lg:[transform:translateY(var(--fan-y))_rotate(var(--fan-rotate))] lg:hover:z-20"
    >
      <article
        style={{ backgroundColor: workshop.cardColor }}
        className="relative aspect-[3/4] overflow-hidden rounded-2xl shadow-lg ring-1 ring-black/8 transition-shadow duration-300 group-hover:shadow-2xl"
      >
        <Link
          href={workshopHref}
          aria-label={`Ver taller ${workshop.name} en ${workshop.neighborhood}`}
          className="absolute inset-0 z-10 rounded-2xl"
        />

        <img
          src={workshop.portraitImage}
          alt={`${workshop.masterName} de ${workshop.name} en ${workshop.neighborhood}`}
          loading="lazy"
          className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
        />

        {workshop.slug === "taller-martha" ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-4 z-[5] px-4 text-center"
          >
            <span className="block font-condensed text-[2.35rem] leading-[0.86] font-extrabold tracking-tight text-white/95 uppercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.16)] sm:text-[2.6rem]">
              Taller
              <br />
              Martha
            </span>
          </div>
        ) : null}

        <div
          title="Taller verificado en Cartago"
          className="pointer-events-none absolute top-3.5 right-3.5 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 shadow-sm"
        >
          <BadgeCheck className="h-4.5 w-4.5 text-whatsapp" aria-hidden="true" />
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-4 pt-14 pb-4">
          <div className="flex items-end justify-between gap-2.5">
            <div className="min-w-0 text-white">
              <p className="truncate text-sm font-bold tracking-tight">
                {workshop.name}
              </p>
              <p className="mt-0.5 truncate text-xs text-white/90">
                {craftLabel} · {workshop.neighborhood} ✓
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-white/75">
                {garmentLabel}
              </p>
            </div>

            <div className="pointer-events-auto relative z-20 flex shrink-0 items-center gap-1">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Escribir por WhatsApp a ${workshop.name}`}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-whatsapp text-white shadow-sm transition-colors hover:bg-whatsapp-hover xl:h-9 xl:w-9"
              >
                <MessageCircle className="h-3.5 w-3.5 xl:h-4 xl:w-4" aria-hidden="true" />
              </a>
              <Link
                href={workshopHref}
                aria-label={`Abrir perfil de ${workshop.name}`}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-ink shadow-sm transition-colors hover:bg-white xl:h-9 xl:w-9"
              >
                <ArrowUpRight className="h-3.5 w-3.5 xl:h-4 xl:w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </article>
    </motion.div>
  );
}

export function WorkshopFan({ garments = SEED_GARMENTS }: WorkshopFanProps) {
  const prefersReducedMotion = useHydratedReducedMotion();

  const garmentCounts = new Map<string, number>();
  for (const garment of garments) {
    garmentCounts.set(
      garment.workshopSlug,
      (garmentCounts.get(garment.workshopSlug) ?? 0) + 1,
    );
  }

  return (
    <section
      id="talleres"
      aria-labelledby="talleres-heading"
      className="overflow-hidden bg-gallery py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <h2
            id="talleres-heading"
            className="font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl"
          >
            Conoce los <span className="text-crimson">Talleres</span>
          </h2>
          <p className="max-w-sm text-sm leading-relaxed text-ink-muted sm:text-right">
            Inclina una tarjeta, descubre su oficio y escribe directo por WhatsApp.
          </p>
        </div>

        <div className="mt-12 lg:mt-16 lg:pb-10">
          <div className="-mx-4 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pt-4 pb-6 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-5 lg:gap-4 lg:overflow-visible lg:px-2 lg:pt-6 lg:pb-4">
            {SEED_WORKSHOPS.map((workshop, index) => {
              const pose = FAN_ARC_POSES[index] ?? { rotate: 0, offsetY: 0 };
              const primaryCraft = CRAFT_MAP.get(workshop.primaryCraft);
              const craftLabel = primaryCraft?.shortName ?? workshop.primaryCraft;
              const count = garmentCounts.get(workshop.slug) ?? 0;

              return (
                <WorkshopFanCard
                  key={workshop.id}
                  workshop={workshop}
                  pose={pose}
                  garmentCount={count}
                  craftLabel={craftLabel}
                  reducedMotion={prefersReducedMotion}
                />
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
