"use client";

import { LayoutGroup, motion } from "framer-motion";
import { PILL_SPRING, resolveTransition } from "@/lib/motion";
import { useHydratedReducedMotion } from "@/lib/useHydratedReducedMotion";

export interface CraftFilterOption {
  id: string;
  label: string;
  count: number;
  dotColor?: string;
}

export interface CraftFilterPillsProps {
  options: readonly CraftFilterOption[];
  activeId: string;
  onSelect: (id: string) => void;
  layoutGroupId?: string;
  ariaLabel?: string;
  className?: string;
}

const ACTIVE_PILL_SURFACE =
  "rounded-full border border-crimson bg-crimson ring-2 ring-crimson/35 ring-offset-2 ring-offset-gallery";

export function CraftFilterPills({
  options,
  activeId,
  onSelect,
  layoutGroupId = "craft-filter-pills",
  ariaLabel = "Filtrar por oficio",
  className,
}: CraftFilterPillsProps) {
  const prefersReducedMotion = useHydratedReducedMotion();
  const pillTransition = resolveTransition(prefersReducedMotion, PILL_SPRING);

  return (
    <LayoutGroup id={layoutGroupId}>
      <div
        role="group"
        aria-label={ariaLabel}
        className={`flex flex-wrap items-center justify-center gap-2.5${
          className ? ` ${className}` : ""
        }`}
      >
        {options.map((option) => {
          const isActive = option.id === activeId;

          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onSelect(option.id)}
              aria-pressed={isActive}
              data-testid={`craft-pill-${option.id}`}
              data-count={option.count}
              className={`relative inline-flex cursor-pointer items-center gap-2 overflow-visible rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                isActive
                  ? prefersReducedMotion
                    ? `${ACTIVE_PILL_SURFACE} text-white`
                    : "border-transparent bg-transparent text-white"
                  : "border-border-warm bg-white text-ink hover:border-gold"
              }`}
            >
              {isActive ? (
                prefersReducedMotion ? null : (
                  <motion.span
                    layoutId={`${layoutGroupId}-active-pill`}
                    className={`absolute inset-0 ${ACTIVE_PILL_SURFACE}`}
                    transition={pillTransition}
                    aria-hidden="true"
                  />
                )
              ) : null}

              <span className="relative z-10 inline-flex items-center gap-2">
                {option.dotColor ? (
                  <span
                    className="h-2 w-2 shrink-0 rounded-full border border-black/10"
                    style={{ backgroundColor: option.dotColor }}
                    aria-hidden="true"
                  />
                ) : null}
                <span>{option.label}</span>
                <span
                  className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold tabular-nums ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-linen-deep text-ink-muted"
                  }`}
                >
                  {option.count}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
