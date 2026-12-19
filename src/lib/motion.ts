import type { Transition, Variants } from "framer-motion";

export const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;

export const RACK_SPRING: Transition = {
  type: "spring",
  stiffness: 280,
  damping: 28,
  mass: 0.9,
};

export const SWAY_SPRING: Transition = {
  type: "spring",
  stiffness: 240,
  damping: 18,
  mass: 0.8,
};

export const PILL_SPRING: Transition = {
  type: "spring",
  stiffness: 380,
  damping: 32,
};

export const HEART_SPRING: Transition = {
  type: "spring",
  stiffness: 460,
  damping: 20,
};

export const MODAL_SPRING: Transition = {
  type: "spring",
  stiffness: 300,
  damping: 30,
};

export const INSTANT_TRANSITION: Transition = { duration: 0.01 };

export const VIEWPORT_ONCE = { once: true, amount: 0.15 } as const;

export function resolveTransition(
  reduced: boolean | null | undefined,
  transition: Transition,
): Transition {
  return reduced ? INSTANT_TRANSITION : transition;
}

export function getCardEntranceVariants(
  reduced: boolean | null | undefined,
): Variants {
  if (reduced) {
    return {
      hidden: { opacity: 1, y: 0 },
      visible: {
        opacity: 1,
        y: 0,
        transition: INSTANT_TRANSITION,
      },
    };
  }

  return {
    hidden: { opacity: 0, y: 14 },
    visible: (index: number = 0) => ({
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.55,
        ease: EDITORIAL_EASE,
        delay: Math.max(0, index) * 0.06,
      },
    }),
  };
}

export function getFadeCrossfadeVariants(
  reduced: boolean | null | undefined,
): Variants {
  if (reduced) {
    return {
      hidden: { opacity: 1 },
      visible: { opacity: 1, transition: INSTANT_TRANSITION },
      exit: { opacity: 1, transition: INSTANT_TRANSITION },
    };
  }

  return {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { duration: 0.42, ease: EDITORIAL_EASE },
    },
    exit: {
      opacity: 0,
      transition: { duration: 0.28, ease: EDITORIAL_EASE },
    },
  };
}
