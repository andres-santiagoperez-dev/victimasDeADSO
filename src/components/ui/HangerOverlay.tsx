import { useId } from "react";
import type { Garment } from "@/types/domain";

export interface HangerOverlayProps {
  className?: string;
}

export function shouldShowHangerOverlay(
  garment: Pick<Garment, "source" | "externalId" | "hasBuiltInHanger">,
): boolean {
  if (
    garment.source === "telegram" ||
    garment.externalId?.startsWith("tg-") ||
    garment.hasBuiltInHanger === true
  ) {
    return false;
  }
  return garment.hasBuiltInHanger === false;
}

export function HangerOverlay({ className }: HangerOverlayProps) {
  const uid = useId();
  const woodGradId = `${uid}-wood`;
  const hookGradId = `${uid}-hook`;

  return (
    <svg
      viewBox="0 0 200 62"
      fill="none"
      aria-hidden="true"
      data-testid="garment-hanger-overlay"
      className={
        className ??
        "pointer-events-none absolute inset-x-0 top-0 z-0 w-full select-none"
      }
    >
      <defs>
        <linearGradient
          id={woodGradId}
          x1="46"
          y1="26"
          x2="154"
          y2="56"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#6D3D23" />
          <stop offset="50%" stopColor="#854D2E" />
          <stop offset="100%" stopColor="#582E18" />
        </linearGradient>
        <linearGradient
          id={hookGradId}
          x1="92"
          y1="6"
          x2="108"
          y2="28"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#9A958E" />
          <stop offset="50%" stopColor="#66615B" />
          <stop offset="100%" stopColor="#8A847D" />
        </linearGradient>
      </defs>

      {/* Chrome metal hook positioned to latch over the horizontal rod (~5% from top of 4:5 frame) */}
      <path
        d="M93.5 14.5C93.5 10.2 96.6 7.5 100.3 7.5C104.2 7.5 107.2 10.3 107.2 14C107.2 17.5 104.4 19.2 101.8 21.1C100.6 22 100 23.2 100 24.8V28"
        stroke={`url(#${hookGradId})`}
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Horizontal inner wood crossbar */}
      <rect
        x="62"
        y="48.5"
        width="76"
        height="2.8"
        rx="1.4"
        fill="#5B311B"
        opacity="0.88"
      />

      {/* Sculpted wooden hanger shoulders */}
      <path
        d="M100 27.5C92.5 27.5 85.5 31.5 76.5 36.8C65.5 43.3 53.5 47.4 45.5 50.2C43.2 51 42.3 53.2 43.4 55.1C44.4 56.8 46.6 57.2 49.2 56.4C62.5 52.3 80.5 43.5 92.2 38.4C96.7 36.4 103.3 36.4 107.8 38.4C119.5 43.5 137.5 52.3 150.8 56.4C153.4 57.2 155.6 56.8 156.6 55.1C157.7 53.2 156.8 51 154.5 50.2C146.5 47.4 134.5 43.3 123.5 36.8C114.5 31.5 107.5 27.5 100 27.5Z"
        fill={`url(#${woodGradId})`}
      />

      {/* Subtle top wood highlight */}
      <path
        d="M100 28.8C93 28.8 86.2 32.6 77.5 37.7C68 43.3 57.2 47.2 49 50.1"
        stroke="#A46B47"
        strokeWidth="1"
        strokeLinecap="round"
        opacity="0.45"
      />
    </svg>
  );
}
