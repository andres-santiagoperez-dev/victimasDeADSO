import { timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import {
  CRAFT_MAP,
  GARMENT_COLOR_MAP,
  GARMENT_SIZES,
  WORKSHOP_MAP,
} from "@/data/catalog";
import {
  DEFAULT_TELEGRAM_WORKSHOP_SLUG,
  getAllGarments,
  resolveTelegramWorkshopSlug,
  toPublicGarment,
  upsertTelegramGarment,
} from "@/lib/catalog-store";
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
  const garments = allGarments
    .filter((garment) => {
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
    })
    .map(toPublicGarment);

  return NextResponse.json({
    garments,
    count: garments.length,
  });
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function parseNonNegativeNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    return value;
  }
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value.trim());
    if (Number.isFinite(parsed) && parsed >= 0) {
      return parsed;
    }
  }
  return undefined;
}

function parseOptionalBoolean(value: unknown): boolean | undefined {
  if (typeof value === "boolean") {
    return value;
  }
  return undefined;
}

function safeTokenEquals(provided: string, expected: string): boolean {
  const providedBuf = Buffer.from(provided, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }
  return timingSafeEqual(providedBuf, expectedBuf);
}

function extractRequestToken(request: NextRequest): string | null {
  const authHeader = request.headers.get("authorization")?.trim();
  if (authHeader) {
    const match = /^Bearer\s+(.+)$/i.exec(authHeader);
    if (match?.[1]?.trim()) {
      return match[1].trim();
    }
  }
  const legacySecret = request.headers.get("x-telegram-secret")?.trim();
  return legacySecret || null;
}

function isAuthorizedRequest(request: NextRequest): boolean {
  const configuredTokens = [
    process.env.HILVAN_API_TOKEN?.trim(),
    process.env.TELEGRAM_WEBHOOK_SECRET?.trim(),
  ].filter((token): token is string => Boolean(token));

  if (configuredTokens.length === 0) {
    return true;
  }

  const providedToken = extractRequestToken(request);
  if (!providedToken) {
    return false;
  }

  return configuredTokens.some((expected) =>
    safeTokenEquals(providedToken, expected),
  );
}

export async function POST(request: NextRequest) {
  if (!isAuthorizedRequest(request)) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "No autorizado: Authorization Bearer o x-telegram-secret inválido.",
      },
      { status: 401 },
    );
  }

  let body: Record<string, unknown>;
  try {
    const parsed = (await request.json()) as unknown;
    if (!isRecord(parsed)) {
      return NextResponse.json(
        { ok: false, error: "El cuerpo JSON debe ser un objeto válido." },
        { status: 400 },
      );
    }
    body = parsed;
  } catch {
    return NextResponse.json(
      { ok: false, error: "JSON inválido en el cuerpo de la solicitud." },
      { status: 400 },
    );
  }

  const costurera = isRecord(body.costurera) ? body.costurera : undefined;
  const prenda = isRecord(body.prenda) ? body.prenda : undefined;
  const isNestedPayload = Boolean(prenda || costurera);

  const rawExternalId =
    body.external_id ??
    body.externalId ??
    prenda?.external_id ??
    prenda?.externalId;
  const rawPhotoMessageId =
    body.photo_message_id ??
    body.photoMessageId ??
    prenda?.photo_message_id ??
    prenda?.photoMessageId;
  const rawDraftStamp =
    body.draftStamp ??
    body.draft_stamp ??
    prenda?.draftStamp ??
    prenda?.draft_stamp;

  const normalizeTokenPart = (value: unknown): string | undefined => {
    if (typeof value === "number" && Number.isFinite(value)) {
      return String(Math.trunc(value));
    }
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
    return undefined;
  };

  const photoMsgPart = normalizeTokenPart(rawPhotoMessageId);
  const draftStampPart = normalizeTokenPart(rawDraftStamp);
  const uniquePublicationPart = photoMsgPart ?? draftStampPart;
  const telegramIdPart = normalizeTokenPart(
    costurera?.telegram_id ?? costurera?.telegramId,
  );

  let externalId: string | undefined;
  if (isNonEmptyString(rawExternalId)) {
    const baseExternalId = rawExternalId.trim();
    externalId =
      uniquePublicationPart && !baseExternalId.includes(uniquePublicationPart)
        ? `${baseExternalId}-${uniquePublicationPart}`
        : baseExternalId;
  } else if (uniquePublicationPart) {
    externalId = `tg-${telegramIdPart ?? "pub"}-${uniquePublicationPart}`;
  }

  const rawWorkshopSlug =
    costurera?.workshop_slug ??
    costurera?.workshopSlug ??
    body.workshopSlug ??
    body.workshop_slug;

  const rawTitle = prenda?.titulo ?? prenda?.title ?? body.title ?? body.titulo;
  const rawPrice =
    prenda?.precio_cop ??
    prenda?.priceMinCop ??
    body.priceMinCop ??
    body.precio_cop;
  const rawPriceLabel =
    prenda?.precio_label ?? prenda?.priceLabel ?? body.priceLabel;
  const rawProductionCost =
    prenda?.costo_produccion_cop ??
    prenda?.productionCostCop ??
    body.productionCostCop ??
    body.costo_produccion_cop;
  const rawProductionHours =
    prenda?.tiempo_horas ??
    prenda?.productionHours ??
    body.productionHours ??
    body.tiempo_horas;
  const rawStock = prenda?.stock ?? body.stock;
  const rawImageUrl =
    prenda?.foto_url ?? prenda?.imageUrl ?? body.imageUrl ?? body.foto_url;
  const rawCraftId =
    prenda?.oficio ?? prenda?.craftId ?? body.craftId ?? body.oficio;
  const rawDescription =
    prenda?.descripcion ??
    prenda?.description ??
    body.description ??
    body.descripcion;
  const rawAudioSummary =
    prenda?.resumen_audio ??
    prenda?.audioSummary ??
    body.audioSummary ??
    body.resumen_audio;
  const rawFabric =
    prenda?.tela ?? prenda?.fabric ?? body.fabric ?? body.tela;
  const rawTechnique =
    prenda?.tecnica ?? prenda?.technique ?? body.technique ?? body.tecnica;
  const rawTurnaroundDays =
    prenda?.dias_entrega ??
    prenda?.turnaroundDays ??
    body.turnaroundDays ??
    body.dias_entrega;
  const rawReadyToShip =
    prenda?.ready_to_ship ??
    prenda?.readyToShip ??
    body.readyToShip ??
    body.ready_to_ship;
  const rawSizes = prenda?.tallas ?? prenda?.sizes ?? body.sizes ?? body.tallas;
  const rawColor = prenda?.color ?? body.color;
  const rawColorHex =
    prenda?.color_hex ?? prenda?.colorHex ?? body.colorHex ?? body.color_hex;
  const rawTags = prenda?.tags ?? body.tags;
  const rawHasBuiltInHanger =
    prenda?.has_built_in_hanger ??
    prenda?.hasBuiltInHanger ??
    body.hasBuiltInHanger ??
    body.has_built_in_hanger;

  const priceMinCop = parseNonNegativeNumber(rawPrice);
  const parsedStock = parseNonNegativeNumber(rawStock);
  const parsedProductionCost = parseNonNegativeNumber(rawProductionCost);
  const parsedProductionHours = parseNonNegativeNumber(rawProductionHours);

  const missingFields: string[] = [];
  if (!isNonEmptyString(rawTitle)) {
    missingFields.push(isNestedPayload ? "prenda.titulo" : "title");
  }
  if (priceMinCop === undefined) {
    missingFields.push(isNestedPayload ? "prenda.precio_cop" : "priceMinCop");
  }
  if (!isNonEmptyString(rawImageUrl)) {
    missingFields.push(isNestedPayload ? "prenda.foto_url" : "imageUrl");
  }
  if (rawStock !== undefined && parsedStock === undefined) {
    missingFields.push(isNestedPayload ? "prenda.stock" : "stock");
  }

  if (missingFields.length > 0) {
    return NextResponse.json(
      {
        ok: false,
        error: `Faltan campos requeridos o son inválidos: ${missingFields.join(", ")}`,
      },
      { status: 400 },
    );
  }

  const workshopSlug = resolveTelegramWorkshopSlug(rawWorkshopSlug);
  const workshop = WORKSHOP_MAP.get(workshopSlug)!;

  const craftId = (
    isNonEmptyString(rawCraftId) ? rawCraftId.trim() : workshop.primaryCraft
  ) as CraftId;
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

  const readyToShip = parseOptionalBoolean(rawReadyToShip);
  const roundedStock =
    parsedStock !== undefined ? Math.round(parsedStock) : undefined;
  const effectiveReadyToShip =
    readyToShip ?? (roundedStock !== undefined ? roundedStock > 0 : false);

  const parsedTurnaround = parseNonNegativeNumber(rawTurnaroundDays);
  const turnaroundDays =
    parsedTurnaround !== undefined && parsedTurnaround >= 1
      ? Math.round(parsedTurnaround)
      : effectiveReadyToShip
        ? 2
        : 5;

  const parsedSizes = Array.isArray(rawSizes)
    ? rawSizes.filter(
        (size): size is GarmentSize =>
          typeof size === "string" && VALID_SIZE_SET.has(size),
      )
    : undefined;

  const parsedColor =
    isNonEmptyString(rawColor) &&
    GARMENT_COLOR_MAP.has(rawColor.trim() as GarmentColor)
      ? (rawColor.trim() as GarmentColor)
      : undefined;

  const parsedTags = Array.isArray(rawTags)
    ? rawTags
        .filter((tag): tag is string => isNonEmptyString(tag))
        .map((tag) => tag.trim())
    : undefined;

  const audioSummary = isNonEmptyString(rawAudioSummary)
    ? rawAudioSummary.trim()
    : undefined;

  const description = isNonEmptyString(rawDescription)
    ? rawDescription.trim()
    : audioSummary ||
      `Prenda artesanal confeccionada por ${workshop.name} en Cartago.`;

  const explicitHanger = parseOptionalBoolean(rawHasBuiltInHanger);
  const hasBuiltInHanger = explicitHanger ?? true;

  const payload: TelegramPublishPayload = {
    externalId,
    workshopSlug,
    title: (rawTitle as string).trim(),
    craftId,
    priceMinCop: priceMinCop as number,
    priceLabel: isNonEmptyString(rawPriceLabel)
      ? rawPriceLabel.trim()
      : undefined,
    productionCostCop: parsedProductionCost,
    productionHours: parsedProductionHours,
    fabric: isNonEmptyString(rawFabric)
      ? rawFabric.trim()
      : "Tela artesanal de taller",
    technique: isNonEmptyString(rawTechnique)
      ? rawTechnique.trim()
      : "Confección tradicional",
    turnaroundDays,
    stock: roundedStock,
    readyToShip,
    description,
    imageUrl: (rawImageUrl as string).trim(),
    audioSummary,
    sizes: parsedSizes && parsedSizes.length > 0 ? parsedSizes : undefined,
    color: parsedColor,
    colorHex: isNonEmptyString(rawColorHex) ? rawColorHex.trim() : undefined,
    tags: parsedTags && parsedTags.length > 0 ? parsedTags : undefined,
    hasBuiltInHanger,
  };

  const { garment, action } = await upsertTelegramGarment(payload);

  revalidatePath("/");
  revalidatePath("/perchero");
  revalidatePath("/oficios");
  revalidatePath("/talleres");
  revalidatePath(`/talleres/${workshopSlug}`);
  if (workshopSlug !== DEFAULT_TELEGRAM_WORKSHOP_SLUG) {
    revalidatePath(`/talleres/${DEFAULT_TELEGRAM_WORKSHOP_SLUG}`);
  }

  return NextResponse.json(
    {
      ok: true,
      action,
      external_id: garment.externalId ?? null,
      workshopSlug,
      garment: toPublicGarment(garment),
      catalogUrl: `/perchero?taller=${workshopSlug}`,
      workshopUrl: `/talleres/${workshopSlug}`,
    },
    { status: action === "created" ? 201 : 200 },
  );
}
