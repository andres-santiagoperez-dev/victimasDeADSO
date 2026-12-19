import { NextRequest, NextResponse } from "next/server";
import {
  CRAFT_MAP,
  GARMENT_COLOR_MAP,
  GARMENT_SIZES,
  SEED_WORKSHOPS,
  WORKSHOP_MAP,
} from "@/data/catalog";
import { addTelegramGarment, getAllGarments } from "@/lib/catalog-store";
import type {
  CraftId,
  GarmentColor,
  GarmentSize,
  TelegramPublishPayload,
} from "@/types/domain";

export const dynamic = "force-dynamic";

const VALID_SIZE_SET = new Set<string>(GARMENT_SIZES);

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const craftFilter = searchParams.get("craft")?.trim() || null;
  const workshopFilter = searchParams.get("workshop")?.trim() || null;
  const sizeFilter = searchParams.get("size")?.trim() || null;
  const colorFilter = searchParams.get("color")?.trim().toLowerCase() || null;
  const readyFilter = searchParams.get("ready")?.trim() || null;
  const inStockFilter = searchParams.get("inStock")?.trim() || null;

  const allGarments = await getAllGarments();
  const garments = allGarments.filter((garment) => {
    if (craftFilter && garment.craftId !== craftFilter) {
      return false;
    }
    if (workshopFilter && garment.workshopSlug !== workshopFilter) {
      return false;
    }
    if (sizeFilter && !garment.sizes.includes(sizeFilter as GarmentSize)) {
      return false;
    }
    if (colorFilter && garment.color.toLowerCase() !== colorFilter) {
      return false;
    }
    if (readyFilter === "true" && !garment.readyToShip) {
      return false;
    }
    if (inStockFilter === "true" && garment.stock <= 0) {
      return false;
    }
    return true;
  });

  return NextResponse.json({
    garments,
    count: garments.length,
  });
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export async function POST(request: NextRequest) {
  const configuredSecret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  if (configuredSecret) {
    const providedSecret = request.headers.get("x-telegram-secret")?.trim();
    if (providedSecret !== configuredSecret) {
      return NextResponse.json(
        { ok: false, error: "No autorizado: x-telegram-secret inválido." },
        { status: 401 },
      );
    }
  }

  let body: Record<string, unknown>;
  try {
    const parsed = (await request.json()) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json(
        { ok: false, error: "El cuerpo JSON debe ser un objeto válido." },
        { status: 400 },
      );
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, error: "JSON inválido en el cuerpo de la solicitud." },
      { status: 400 },
    );
  }

  const missingFields: string[] = [];
  if (!isNonEmptyString(body.workshopSlug)) missingFields.push("workshopSlug");
  if (!isNonEmptyString(body.title)) missingFields.push("title");
  if (!isNonEmptyString(body.craftId)) missingFields.push("craftId");
  if (
    typeof body.priceMinCop !== "number" ||
    !Number.isFinite(body.priceMinCop) ||
    body.priceMinCop < 0
  ) {
    missingFields.push("priceMinCop");
  }
  if (!isNonEmptyString(body.description)) missingFields.push("description");
  if (!isNonEmptyString(body.imageUrl)) missingFields.push("imageUrl");

  if (missingFields.length > 0) {
    return NextResponse.json(
      {
        ok: false,
        error: `Faltan campos requeridos o son inválidos: ${missingFields.join(", ")}`,
      },
      { status: 400 },
    );
  }

  const workshopSlug = (body.workshopSlug as string).trim();
  if (!WORKSHOP_MAP.has(workshopSlug)) {
    return NextResponse.json(
      {
        ok: false,
        error: `workshopSlug "${workshopSlug}" no existe.`,
        validWorkshopSlugs: SEED_WORKSHOPS.map((w) => w.slug),
      },
      { status: 400 },
    );
  }

  const craftId = (body.craftId as string).trim() as CraftId;
  if (!CRAFT_MAP.has(craftId)) {
    return NextResponse.json(
      {
        ok: false,
        error: `craftId "${craftId}" no es válido.`,
        validCraftIds: Array.from(CRAFT_MAP.keys()),
      },
      { status: 400 },
    );
  }

  const readyToShip =
    typeof body.readyToShip === "boolean" ? body.readyToShip : true;
  const parsedStock =
    typeof body.stock === "number" &&
    Number.isFinite(body.stock) &&
    body.stock >= 0
      ? Math.round(body.stock)
      : undefined;
  const turnaroundDays =
    typeof body.turnaroundDays === "number" &&
    Number.isFinite(body.turnaroundDays) &&
    body.turnaroundDays >= 1
      ? Math.round(body.turnaroundDays)
      : readyToShip
        ? 2
        : 5;

  const parsedSizes = Array.isArray(body.sizes)
    ? body.sizes.filter(
        (size): size is GarmentSize =>
          typeof size === "string" && VALID_SIZE_SET.has(size),
      )
    : undefined;

  const parsedColor =
    isNonEmptyString(body.color) &&
    GARMENT_COLOR_MAP.has(body.color.trim() as GarmentColor)
      ? (body.color.trim() as GarmentColor)
      : undefined;

  const parsedTags = Array.isArray(body.tags)
    ? body.tags
        .filter((tag): tag is string => isNonEmptyString(tag))
        .map((tag) => tag.trim())
    : undefined;

  const payload: TelegramPublishPayload = {
    workshopSlug,
    title: (body.title as string).trim(),
    craftId,
    priceMinCop: body.priceMinCop as number,
    priceLabel: isNonEmptyString(body.priceLabel)
      ? body.priceLabel.trim()
      : undefined,
    fabric: isNonEmptyString(body.fabric)
      ? body.fabric.trim()
      : "Tela artesanal de taller",
    technique: isNonEmptyString(body.technique)
      ? body.technique.trim()
      : "Confección tradicional",
    turnaroundDays,
    stock: parsedStock,
    readyToShip,
    description: (body.description as string).trim(),
    imageUrl: (body.imageUrl as string).trim(),
    audioSummary: isNonEmptyString(body.audioSummary)
      ? body.audioSummary.trim()
      : undefined,
    sizes: parsedSizes && parsedSizes.length > 0 ? parsedSizes : undefined,
    color: parsedColor,
    colorHex: isNonEmptyString(body.colorHex)
      ? body.colorHex.trim()
      : undefined,
    tags: parsedTags && parsedTags.length > 0 ? parsedTags : undefined,
  };

  const garment = await addTelegramGarment(payload);

  return NextResponse.json({ ok: true, garment }, { status: 201 });
}
