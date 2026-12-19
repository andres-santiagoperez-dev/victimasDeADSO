import type { Garment } from "@/types/domain";

export type StockTone = "available" | "low" | "order";

export interface GarmentStockInfo {
  count: number;
  inStock: boolean;
  isLowStock: boolean;
  tone: StockTone;
  shortLabel: string;
  detailLabel: string;
  badgeClassName: string;
  dotClassName: string;
}

export function getGarmentStockInfo(
  garment: Pick<Garment, "stock" | "readyToShip" | "turnaroundDays">,
): GarmentStockInfo {
  const count = Number.isFinite(garment.stock)
    ? Math.max(0, Math.round(garment.stock))
    : 0;

  if (count <= 0) {
    return {
      count: 0,
      inStock: false,
      isLowStock: false,
      tone: "order",
      shortLabel: "Bajo pedido",
      detailLabel: `Sin stock inmediato · Confección en ${garment.turnaroundDays} días`,
      badgeClassName: "border-border-warm bg-linen text-ink-muted",
      dotClassName: "bg-ink-muted/60",
    };
  }

  if (count === 1) {
    return {
      count,
      inStock: true,
      isLowStock: true,
      tone: "low",
      shortLabel: "Última unidad",
      detailLabel: "Última unidad en stock · Entrega inmediata",
      badgeClassName: "border-gold/45 bg-gold/12 text-crimson",
      dotClassName: "bg-gold",
    };
  }

  if (count === 2) {
    return {
      count,
      inStock: true,
      isLowStock: true,
      tone: "low",
      shortLabel: "Últimas 2 uds.",
      detailLabel: "Últimas 2 unidades en stock",
      badgeClassName: "border-gold/45 bg-gold/12 text-crimson",
      dotClassName: "bg-gold",
    };
  }

  return {
    count,
    inStock: true,
    isLowStock: false,
    tone: "available",
    shortLabel: `${count} en stock`,
    detailLabel: `${count} unidades disponibles en taller`,
    badgeClassName: "border-whatsapp/25 bg-whatsapp/10 text-whatsapp",
    dotClassName: "bg-whatsapp",
  };
}
