"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { CheckCircle2, MessageCircle, Sparkles } from "lucide-react";
import { FavoriteButton } from "@/components/ui/FavoriteButton";
import {
  HangerOverlay,
  shouldShowHangerOverlay,
} from "@/components/ui/HangerOverlay";
import { CRAFT_MAP } from "@/data/catalog";
import {
  getCardEntranceVariants,
  VIEWPORT_ONCE,
} from "@/lib/motion";
import { getGarmentStockInfo } from "@/lib/stock";
import { useHydratedReducedMotion } from "@/lib/useHydratedReducedMotion";
import { buildGarmentInquiryUrl } from "@/lib/whatsapp";
import type { Garment, Workshop } from "@/types/domain";

export interface GarmentCardProps {
  garment: Garment;
  workshop?: Workshop;
  isFavorite: boolean;
  onToggleFavorite: (garmentId: string) => void;
  onSelectGarment: (garmentId: string) => void;
  index?: number;
  showWorkshopLink?: boolean;
  className?: string;
}

export function GarmentCard({
  garment,
  workshop,
  isFavorite,
  onToggleFavorite,
  onSelectGarment,
  index = 0,
  showWorkshopLink = true,
  className,
}: GarmentCardProps) {
  const prefersReducedMotion = useHydratedReducedMotion();
  const craft = CRAFT_MAP.get(garment.craftId);
  const stockInfo = getGarmentStockInfo(garment);
  const showHangerOverlay = shouldShowHangerOverlay(garment);
  const whatsappUrl = workshop
    ? buildGarmentInquiryUrl(garment, workshop)
    : null;

  const hoverClass = prefersReducedMotion
    ? ""
    : "transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-gold/75 hover:shadow-md";

  const imageHoverClass = prefersReducedMotion
    ? ""
    : "transition-transform duration-300 group-hover:scale-[1.03]";

  return (
    <motion.article
      data-testid={`garment-card-${garment.id}`}
      variants={getCardEntranceVariants(prefersReducedMotion)}
      initial="hidden"
      whileInView="visible"
      viewport={VIEWPORT_ONCE}
      custom={index}
      className={`group flex flex-col overflow-hidden rounded-2xl border border-border-warm bg-white ${hoverClass}${
        className ? ` ${className}` : ""
      }`}
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden border-b border-border-warm/60 bg-white p-4">
        <div className="pointer-events-none absolute top-3 left-3 z-10">
          {garment.source === "telegram" ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-gold/45 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-crimson shadow-xs">
              <Sparkles className="h-3 w-3 text-gold" aria-hidden="true" />
              Nuevo · Telegram
            </span>
          ) : garment.readyToShip ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border-warm bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-ink shadow-xs">
              <span
                className="h-1.5 w-1.5 rounded-full bg-whatsapp"
                aria-hidden="true"
              />
              Entrega inmediata
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full border border-border-warm bg-linen/95 px-2.5 py-1 text-[11px] font-medium text-ink-muted">
              En {garment.turnaroundDays} días
            </span>
          )}
        </div>

        <div className="absolute top-3 right-3 z-10">
          <FavoriteButton
            isFavorite={isFavorite}
            onToggle={() => onToggleFavorite(garment.id)}
            garmentTitle={garment.title}
            size="sm"
            testId={`garment-card-fav-${garment.id}`}
          />
        </div>

        <button
          type="button"
          onClick={() => onSelectGarment(garment.id)}
          aria-label={`Abrir detalle de ${garment.title}`}
          className="flex h-full w-full cursor-pointer items-center justify-center bg-white"
        >
          {showHangerOverlay ? (
            <div className="relative flex h-full w-full items-start justify-center bg-white select-none">
              <HangerOverlay />
              <img
                src={garment.image}
                alt={garment.title}
                loading="lazy"
                draggable={false}
                className={`relative z-10 h-full w-full object-contain object-top pt-[15%] select-none ${imageHoverClass}`}
              />
            </div>
          ) : (
            <img
              src={garment.image}
              alt={garment.title}
              loading="lazy"
              draggable={false}
              className={`h-full w-full object-contain select-none ${imageHoverClass}`}
            />
          )}
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
            <span
              className="h-3 w-3 shrink-0 rounded-full border border-ink/20"
              style={{ backgroundColor: garment.colorHex }}
              aria-hidden="true"
            />
            <span>{garment.color}</span>
          </span>

          {craft ? (
            <span className="rounded-full bg-linen px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted">
              {craft.shortName}
            </span>
          ) : null}
        </div>

        <h3 className="mt-2 line-clamp-2 text-base leading-snug font-bold text-ink">
          <button
            type="button"
            onClick={() => onSelectGarment(garment.id)}
            className="cursor-pointer text-left transition-colors hover:text-crimson"
          >
            {garment.title}
          </button>
        </h3>

        <div className="mt-1 flex items-center justify-between gap-2">
          <p className="text-base font-extrabold tracking-wide text-crimson">
            {garment.priceLabel}
          </p>
          <span
            data-testid={`garment-stock-${garment.id}`}
            data-stock-count={stockInfo.count}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${stockInfo.badgeClassName}`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${stockInfo.dotClassName}`}
              aria-hidden="true"
            />
            {stockInfo.shortLabel}
          </span>
        </div>

        {garment.sizes.length > 0 ? (
          <div
            className="mt-2.5 flex flex-wrap gap-1"
            aria-label="Tallas disponibles"
          >
            {garment.sizes.map((size) => (
              <span
                key={size}
                className="rounded-md border border-border-warm bg-linen/70 px-2 py-0.5 text-[11px] font-semibold text-ink"
              >
                {size}
              </span>
            ))}
          </div>
        ) : null}

        {showWorkshopLink && workshop ? (
          <div className="mt-3">
            <Link
              href={`/talleres/${workshop.slug}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted transition-colors hover:text-crimson"
            >
              <span>{workshop.name}</span>
              {workshop.verified ? (
                <CheckCircle2
                  className="h-3.5 w-3.5 shrink-0 text-whatsapp"
                  aria-label="Taller verificado"
                />
              ) : null}
            </Link>
          </div>
        ) : null}

        <div className="mt-auto flex items-center gap-2 pt-4">
          <button
            type="button"
            onClick={() => onSelectGarment(garment.id)}
            className="flex-1 cursor-pointer rounded-full border border-border-warm bg-white px-3 py-2 text-xs font-semibold text-ink transition-colors hover:border-gold hover:bg-linen"
          >
            Ver detalle
          </button>

          {whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-whatsapp px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-whatsapp-hover"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>WhatsApp</span>
            </a>
          ) : null}
        </div>
      </div>
    </motion.article>
  );
}
