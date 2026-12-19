import type { Garment, GarmentSize, Workshop } from "@/types/domain";

export const TELEGRAM_BOT_URL =
  process.env.NEXT_PUBLIC_TELEGRAM_BOT_URL?.trim() || "";

export const HAS_TELEGRAM_BOT = TELEGRAM_BOT_URL.length > 0;

function sanitizeWhatsAppNumber(phone: string): string {
  return phone.replace(/\D/g, "");
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const cleanPhone = sanitizeWhatsAppNumber(phone);
  const encodedMessage = encodeURIComponent(message);
  return `https://wa.me/${cleanPhone}?text=${encodedMessage}`;
}

export function buildGarmentInquiryUrl(
  garment: Garment,
  workshop: Workshop,
  selectedSize?: GarmentSize,
): string {
  const availability = garment.readyToShip
    ? "vi que está lista para entrega"
    : `vi que la confeccionan en ${garment.turnaroundDays} días`;

  const sizeNote = selectedSize ? ` en talla ${selectedSize}` : "";
  const message = [
    `Hola ${workshop.masterName}, te escribo desde HILVAN · Cartago.`,
    `Me interesa la prenda "${garment.title}" (${garment.priceLabel})${sizeNote} y ${availability}.`,
    `¿Me confirmas disponibilidad, tallas o cómo coordinamos el encargo?`,
  ].join(" ");

  return buildWhatsAppUrl(workshop.whatsappNumber, message);
}

export function buildWorkshopInquiryUrl(workshop: Workshop): string {
  const message = [
    `Hola ${workshop.masterName}, encontré a ${workshop.name} en HILVAN · Cartago.`,
    `Quisiera cotizar un trabajo con ustedes. ¿Tienen agenda esta semana?`,
  ].join(" ");

  return buildWhatsAppUrl(workshop.whatsappNumber, message);
}
