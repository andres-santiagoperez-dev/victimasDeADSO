import { promises as fs } from "node:fs";
import path from "node:path";
import {
  formatCop,
  GARMENT_COLOR_MAP,
  SEED_GARMENTS,
} from "@/data/catalog";
import type {
  Garment,
  GarmentColor,
  GarmentSize,
  TelegramPublishPayload,
} from "@/types/domain";

const DEFAULT_TELEGRAM_SIZES: GarmentSize[] = ["S", "M", "L", "A medida"];
const DEFAULT_TELEGRAM_COLOR: GarmentColor = "Blanco";
const DEFAULT_TELEGRAM_COLOR_HEX = "#F8F6F1";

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
  return [...telegramGarments, ...SEED_GARMENTS];
}

export async function addTelegramGarment(
  payload: TelegramPublishPayload,
): Promise<Garment> {
  const existing = await getTelegramGarments();
  const timestamp = Date.now();
  const baseSlug = slugify(payload.title) || "prenda-taller";
  const readyToShip = payload.readyToShip ?? true;
  const stock =
    typeof payload.stock === "number" && Number.isFinite(payload.stock)
      ? Math.max(0, Math.round(payload.stock))
      : readyToShip
        ? 3
        : 0;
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
    payload.tags && payload.tags.length > 0
      ? payload.tags
      : [payload.craftId];

  const newGarment: Garment = {
    id: `tg-${timestamp}`,
    slug: `${baseSlug}-${String(timestamp).slice(-5)}`,
    title: payload.title.trim(),
    craftId: payload.craftId,
    workshopSlug: payload.workshopSlug,
    priceMinCop: Math.max(0, Math.round(payload.priceMinCop)),
    priceLabel:
      payload.priceLabel?.trim() || formatCop(payload.priceMinCop),
    stock,
    readyToShip,
    turnaroundDays: Math.max(1, Math.round(payload.turnaroundDays)),
    fabric: payload.fabric.trim(),
    technique: payload.technique.trim(),
    description: payload.description.trim(),
    image: payload.imageUrl.trim(),
    detailNote: readyToShip
      ? "Publicada desde el taller por Telegram · Disponible para entrega."
      : `Publicada desde el taller por Telegram · Entrega estimada en ${Math.max(1, Math.round(payload.turnaroundDays))} días.`,
    sizes,
    color,
    colorHex,
    tags,
    createdAt: new Date(timestamp).toISOString(),
    source: "telegram",
    publishedFromAudioSummary: payload.audioSummary?.trim() || undefined,
  };

  const updated = [newGarment, ...existing];
  globalForStore.__hilvanTelegramGarments = updated;
  await writeStoreFile(updated);

  return newGarment;
}
