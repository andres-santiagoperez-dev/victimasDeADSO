import { promises as fs } from "node:fs";
import path from "node:path";
import {
  formatCop,
  GARMENT_COLOR_MAP,
  SEED_GARMENTS,
  WORKSHOP_MAP,
} from "@/data/catalog";
import type {
  Garment,
  GarmentColor,
  GarmentSize,
  TelegramPublishPayload,
} from "@/types/domain";

export const DEFAULT_TELEGRAM_WORKSHOP_SLUG = "taller-martha";

const DEFAULT_TELEGRAM_SIZES: GarmentSize[] = ["S", "M", "L", "A medida"];
const DEFAULT_TELEGRAM_COLOR: GarmentColor = "Blanco";
const DEFAULT_TELEGRAM_COLOR_HEX = "#F8F6F1";

export function resolveTelegramWorkshopSlug(candidate?: unknown): string {
  const envDefault = process.env.TELEGRAM_DEFAULT_WORKSHOP_SLUG?.trim();
  const fallbackSlug =
    envDefault && WORKSHOP_MAP.has(envDefault)
      ? envDefault
      : DEFAULT_TELEGRAM_WORKSHOP_SLUG;

  const singleWorkshopOnly =
    process.env.TELEGRAM_SINGLE_WORKSHOP_MODE?.trim().toLowerCase() === "true";

  if (singleWorkshopOnly) {
    return fallbackSlug;
  }

  if (typeof candidate === "string") {
    const trimmed = candidate.trim();
    if (trimmed.length > 0 && WORKSHOP_MAP.has(trimmed)) {
      return trimmed;
    }
  }

  return fallbackSlug;
}

const STORE_DIR = path.join(process.cwd(), "data");
const STORE_FILE = path.join(STORE_DIR, "telegram-garments.json");

const globalForStore = globalThis as typeof globalThis & {
  __hilvanTelegramGarments?: Garment[];
};

function getMemoryFallback(): Garment[] {
  if (!globalForStore.__hilvanTelegramGarments) {
    globalForStore.__hilvanTelegramGarments = [];
  }
  return globalForStore.__hilvanTelegramGarments;
}

function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function readStoreFile(): Promise<Garment[] | null> {
  try {
    const raw = await fs.readFile(STORE_FILE, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return (parsed as Garment[]).map((garment) => ({
        ...garment,
        workshopSlug: WORKSHOP_MAP.has(garment.workshopSlug)
          ? garment.workshopSlug
          : DEFAULT_TELEGRAM_WORKSHOP_SLUG,
        stock:
          typeof garment.stock === "number" && Number.isFinite(garment.stock)
            ? Math.max(0, Math.round(garment.stock))
            : garment.readyToShip
              ? 1
              : 0,
      }));
    }
    return [];
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT") {
      return [];
    }
    return null;
  }
}

async function writeStoreFile(garments: Garment[]): Promise<boolean> {
  try {
    await fs.mkdir(STORE_DIR, { recursive: true });
    await fs.writeFile(STORE_FILE, JSON.stringify(garments, null, 2), "utf8");
    return true;
  } catch {
    return false;
  }
}

export type UpsertAction = "created" | "updated";

export interface UpsertGarmentResult {
  garment: Garment;
  action: UpsertAction;
}

export function toPublicGarment(garment: Garment): Garment {
  if (garment.productionCostCop === undefined) {
    return garment;
  }
  const { productionCostCop: _omitted, ...publicGarment } = garment;
  void _omitted;
  return publicGarment;
}

export async function getTelegramGarments(): Promise<Garment[]> {
  const fromDisk = await readStoreFile();
  if (fromDisk !== null) {
    globalForStore.__hilvanTelegramGarments = fromDisk;
    return fromDisk;
  }
  return getMemoryFallback();
}

export async function getAllGarments(): Promise<Garment[]> {
  const telegramGarments = await getTelegramGarments();
  return [...telegramGarments.map(toPublicGarment), ...SEED_GARMENTS];
}

function buildDetailNote(readyToShip: boolean, turnaroundDays: number): string {
  return readyToShip
    ? "Publicada desde el taller por Telegram · Disponible para entrega."
    : `Publicada desde el taller por Telegram · Entrega estimada en ${turnaroundDays} días.`;
}

function normalizeOptionalCost(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    return Math.max(0, Math.round(value));
  }
  return undefined;
}

function normalizeOptionalHours(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    return Math.round(value * 10) / 10;
  }
  return undefined;
}

export async function upsertTelegramGarment(
  payload: TelegramPublishPayload,
): Promise<UpsertGarmentResult> {
  const existing = await getTelegramGarments();
  const normalizedExternalId = payload.externalId?.trim() || undefined;
  const existingIndex = normalizedExternalId
    ? existing.findIndex((item) => item.externalId === normalizedExternalId)
    : -1;

  const workshopSlug = resolveTelegramWorkshopSlug(payload.workshopSlug);
  const hasExplicitStock =
    typeof payload.stock === "number" &&
    Number.isFinite(payload.stock) &&
    payload.stock >= 0;
  const priceMinCop = Math.max(0, Math.round(payload.priceMinCop));
  const priceLabel = payload.priceLabel?.trim() || formatCop(priceMinCop);
  const turnaroundDays = Math.max(1, Math.round(payload.turnaroundDays));
  const productionCostCop = normalizeOptionalCost(payload.productionCostCop);
  const productionHours = normalizeOptionalHours(payload.productionHours);

  if (existingIndex !== -1) {
    const current = existing[existingIndex];
    const stock = hasExplicitStock
      ? Math.max(0, Math.round(payload.stock as number))
      : current.stock;
    const readyToShip = payload.readyToShip ?? stock > 0;
    const color = payload.color ?? current.color;
    const colorHex =
      payload.colorHex?.trim() ||
      (payload.color ? GARMENT_COLOR_MAP.get(payload.color) : undefined) ||
      current.colorHex;

    const updatedGarment: Garment = {
      ...current,
      title: payload.title.trim(),
      craftId: payload.craftId,
      workshopSlug,
      priceMinCop,
      priceLabel,
      stock,
      readyToShip,
      turnaroundDays,
      fabric: payload.fabric.trim(),
      technique: payload.technique.trim(),
      description: payload.description.trim(),
      image: payload.imageUrl.trim(),
      detailNote: buildDetailNote(readyToShip, turnaroundDays),
      sizes:
        payload.sizes && payload.sizes.length > 0
          ? payload.sizes
          : current.sizes,
      color,
      colorHex,
      tags:
        payload.tags && payload.tags.length > 0 ? payload.tags : current.tags,
      publishedFromAudioSummary:
        payload.audioSummary?.trim() || current.publishedFromAudioSummary,
      externalId: normalizedExternalId,
      productionCostCop: productionCostCop ?? current.productionCostCop,
      productionHours: productionHours ?? current.productionHours,
      hasBuiltInHanger:
        typeof payload.hasBuiltInHanger === "boolean"
          ? payload.hasBuiltInHanger
          : current.hasBuiltInHanger,
    };

    const updated = [...existing];
    updated[existingIndex] = updatedGarment;
    globalForStore.__hilvanTelegramGarments = updated;
    await writeStoreFile(updated);

    return { garment: updatedGarment, action: "updated" };
  }

  const timestamp = Date.now();
  const baseSlug = slugify(payload.title) || "prenda-taller";
  const stock = hasExplicitStock
    ? Math.max(0, Math.round(payload.stock as number))
    : payload.readyToShip === true
      ? 1
      : 0;
  const readyToShip = payload.readyToShip ?? stock > 0;
  const sizes =
    payload.sizes && payload.sizes.length > 0
      ? payload.sizes
      : [...DEFAULT_TELEGRAM_SIZES];
  const color = payload.color ?? DEFAULT_TELEGRAM_COLOR;
  const colorHex =
    payload.colorHex?.trim() ||
    GARMENT_COLOR_MAP.get(color) ||
    DEFAULT_TELEGRAM_COLOR_HEX;
  const tags =
    payload.tags && payload.tags.length > 0 ? payload.tags : [payload.craftId];

  const newGarment: Garment = {
    id: `tg-${timestamp}`,
    slug: `${baseSlug}-${String(timestamp).slice(-5)}`,
    title: payload.title.trim(),
    craftId: payload.craftId,
    workshopSlug,
    priceMinCop,
    priceLabel,
    stock,
    readyToShip,
    turnaroundDays,
    fabric: payload.fabric.trim(),
    technique: payload.technique.trim(),
    description: payload.description.trim(),
    image: payload.imageUrl.trim(),
    detailNote: buildDetailNote(readyToShip, turnaroundDays),
    sizes,
    color,
    colorHex,
    tags,
    createdAt: new Date(timestamp).toISOString(),
    source: "telegram",
    publishedFromAudioSummary: payload.audioSummary?.trim() || undefined,
    externalId: normalizedExternalId,
    productionCostCop,
    productionHours,
    hasBuiltInHanger: payload.hasBuiltInHanger,
  };

  const updated = [newGarment, ...existing];
  globalForStore.__hilvanTelegramGarments = updated;
  await writeStoreFile(updated);

  return { garment: newGarment, action: "created" };
}

export async function addTelegramGarment(
  payload: TelegramPublishPayload,
): Promise<Garment> {
  const { garment } = await upsertTelegramGarment(payload);
  return garment;
}
