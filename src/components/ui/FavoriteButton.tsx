"use client";

import { motion } from "framer-motion";
import { Heart } from "lucide-react";
import { HEART_SPRING, resolveTransition } from "@/lib/motion";
import { useHydratedReducedMotion } from "@/lib/useHydratedReducedMotion";

export interface FavoriteButtonProps {
  isFavorite: boolean;
  onToggle: () => void;
  garmentTitle: string;
  variant?: "icon" | "pill";
  size?: "sm" | "md" | "lg";
  className?: string;
  testId?: string;
}

const ICON_SIZE_CLASS = {
  sm: "h-9 w-9",
  md: "h-10 w-10",
  lg: "h-11 w-11",
} as const;

const HEART_SIZE_CLASS = {
  sm: "h-4 w-4",
  md: "h-[18px] w-[18px]",
  lg: "h-5 w-5",
} as const;

const PILL_SIZE_CLASS = {
  sm: "gap-1.5 px-3 py-1.5 text-xs",
  md: "gap-2 px-3.5 py-2 text-sm",
  lg: "gap-2 px-4 py-2.5 text-sm",
} as const;

export function FavoriteButton({
  isFavorite,
  onToggle,
  garmentTitle,
  variant = "icon",
  size = "md",
  className,
  testId,
}: FavoriteButtonProps) {
  const prefersReducedMotion = useHydratedReducedMotion();
  const isPill = variant === "pill";

  const stateClass = isFavorite
    ? "border-crimson bg-crimson/10 text-crimson"
    : "border-border-warm bg-white/95 text-ink-muted hover:border-gold hover:text-crimson";

  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onToggle();
      }}
      aria-pressed={isFavorite}
      aria-label={
        isFavorite
          ? `Quitar ${garmentTitle} de guardados`
          : `Guardar ${garmentTitle}`
      }
      data-testid={testId}
      className={`inline-flex cursor-pointer items-center justify-center rounded-full border transition-colors ${stateClass} ${
        isPill ? PILL_SIZE_CLASS[size] : ICON_SIZE_CLASS[size]
      }${className ? ` ${className}` : ""}`}
    >
      <motion.span
        key={isFavorite ? "fav" : "idle"}
        className="inline-flex"
        initial={
          prefersReducedMotion
            ? false
            : { scale: isFavorite ? 0.72 : 1.08 }
        }
        animate={{ scale: 1 }}
        transition={resolveTransition(prefersReducedMotion, HEART_SPRING)}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.88 }}
      >
        <Heart
          className={`${HEART_SIZE_CLASS[size]} ${
            isFavorite ? "fill-crimson text-crimson" : ""
          }`}
          aria-hidden="true"
        />
      </motion.span>
      {isPill ? <span>{isFavorite ? "Guardada" : "Guardar"}</span> : null}
    </button>
  );
}
