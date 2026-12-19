"use client";

import Image from "next/image";
import { CRAFTS } from "@/data/catalog";
import type { CraftId } from "@/types/domain";

export interface FourCraftsGridProps {
  activeCraft: CraftId | "all";
  counts: Record<CraftId, number>;
  onSelectCraft: (craft: CraftId) => void;
}

const NEEDLE_FINIAL_SVG = (
  <svg
    viewBox="0 0 36 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="h-7 w-8 text-gold"
    aria-hidden="true"
  >
    {/* Subtle halo cushion so the finial reads cleanly on the arch apex */}
    <circle cx="18" cy="18" r="10" fill="#FFFFFF" />
    <circle
      cx="18"
      cy="18"
      r="9.25"
      stroke="currentColor"
      strokeWidth="1"
      strokeOpacity="0.35"
    />
    {/* Delicate vertical golden sewing needle */}
    <path
      d="M18 3.5V27.5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    {/* Eye of the needle */}
    <ellipse
      cx="18"
      cy="9.5"
      rx="1.25"
      ry="2.6"
      fill="#FFFFFF"
      stroke="currentColor"
      strokeWidth="1.2"
    />
    {/* Fine thread curve through the needle eye */}
    <path
      d="M12.5 13C14.8 11.2 16.5 9.8 18 9.5C19.6 9.2 21.5 10.6 23.5 13"
      stroke="#7C2230"
      strokeWidth="1.15"
      strokeLinecap="round"
    />
    {/* Needle diamond glint */}
    <path d="M18 25L19.6 27.2L18 29.4L16.4 27.2L18 25Z" fill="currentColor" />
  </svg>
);

export function FourCraftsGrid({
  activeCraft,
  counts,
  onSelectCraft,
}: FourCraftsGridProps) {
  return (
    <section id="oficios" className="bg-gallery py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-3">
              <span
                className="h-px w-8 bg-gold"
                aria-hidden="true"
              />
              <span className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">
                Los oficios de Cartago
              </span>
            </div>

            <h2 className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-5xl">
              Cuatro Oficios.{" "}
              <span className="bg-gradient-to-r from-crimson via-[#A64B32] to-gold bg-clip-text text-transparent">
                Un Mismo Hilo
              </span>
            </h2>
          </div>

          <p className="max-w-sm text-sm leading-relaxed text-ink-muted sm:text-base lg:text-right">
            Del bordado tradicional a la confección por lotes. Encuentra
            talleres verificados y cotiza directo por WhatsApp.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {CRAFTS.map((craft) => {
            const isActive = activeCraft === craft.id;
            const garmentCount = counts[craft.id] ?? 0;

            return (
              <button
                key={craft.id}
                type="button"
                aria-pressed={isActive}
                data-testid={`craft-card-${craft.id}`}
                onClick={() => onSelectCraft(craft.id)}
                className="group relative flex cursor-pointer flex-col items-center text-center focus-visible:outline-none"
              >
                <div
                  className={`relative w-full rounded-t-[999px] rounded-b-xl border-[1.5px] p-1.5 transition-all duration-300 group-focus-visible:ring-2 group-focus-visible:ring-crimson group-focus-visible:ring-offset-4 ${
                    isActive
                      ? "border-crimson bg-linen shadow-[0_14px_34px_-12px_rgba(124,34,48,0.3)] ring-1 ring-crimson/25"
                      : "border-gold/65 bg-gallery group-hover:border-gold group-hover:shadow-[0_16px_36px_-14px_rgba(197,147,65,0.35)]"
                  }`}
                >
                  {/* Golden sewing needle finial centered on the arch peak */}
                  <div className="pointer-events-none absolute -top-4 left-1/2 z-20 -translate-x-1/2 transition-transform duration-300 group-hover:-translate-y-0.5">
                    {NEEDLE_FINIAL_SVG}
                  </div>

                  {/* Subtle outer double-frame glow on hover */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute -inset-1.5 -z-10 rounded-t-[999px] rounded-b-2xl border transition-opacity duration-300 ${
                      isActive
                        ? "border-crimson/35 opacity-100"
                        : "border-gold/30 opacity-0 group-hover:opacity-100"
                    }`}
                  />

                  <div className="relative aspect-[3/4] w-full overflow-hidden rounded-t-[999px] rounded-b-lg bg-linen">
                    <Image
                      src={craft.image}
                      alt={`${craft.name} — ${craft.tagline}`}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
                    />

                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-ink/60 via-ink/15 to-transparent"
                    />

                    <span className="absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-gold/35 bg-ink/80 px-3 py-1 text-[11px] font-medium tracking-wide text-white backdrop-blur-sm">
                      {garmentCount}{" "}
                      {garmentCount === 1 ? "prenda" : "prendas"}
                    </span>
                  </div>
                </div>

                <h3
                  className={`mt-5 text-xs font-semibold tracking-[0.14em] uppercase transition-colors sm:text-sm ${
                    isActive
                      ? "text-crimson"
                      : "text-ink group-hover:text-crimson"
                  }`}
                >
                  {craft.name}
                </h3>

                <p className="mt-1.5 max-w-[26ch] text-sm leading-snug text-ink-muted">
                  {craft.tagline}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
