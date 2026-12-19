export type CraftId = "bordado" | "medida" | "lotes" | "arreglos";

export type GarmentSize = "XS" | "S" | "M" | "L" | "XL" | "A medida";

export type GarmentColor =
  | "Blanco"
  | "Marfil"
  | "Terracota"
  | "Esmeralda"
  | "Mostaza"
  | "Índigo"
  | "Beige"
  | "Carbón";

export interface CraftInfo {
  id: CraftId;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  image: string;
  badge: string;
}

export interface Workshop {
  id: string;
  slug: string;
  name: string;
  displayTitle: string;
  masterName: string;
  craftIds: CraftId[];
  primaryCraft: CraftId;
  neighborhood: string;
  city: string;
  yearsExperience: number;
  verified: boolean;
  whatsappNumber: string;
  turnaroundNote: string;
  bio: string;
  specialties: string[];
  cardColor: string;
  cardTextTone: "light" | "dark";
  portraitImage: string;
}

export interface Garment {
  id: string;
  slug: string;
  title: string;
  craftId: CraftId;
  workshopSlug: string;
  priceLabel: string;
  priceMinCop: number;
  stock: number;
  readyToShip: boolean;
  turnaroundDays: number;
  fabric: string;
  technique: string;
  description: string;
  image: string;
  detailNote: string;
  sizes: GarmentSize[];
  color: GarmentColor;
  colorHex: string;
  tags: string[];
  createdAt: string;
  source: "seed" | "telegram";
  publishedFromAudioSummary?: string;
  externalId?: string;
  productionCostCop?: number;
  productionHours?: number;
  hasBuiltInHanger?: boolean;
}

export interface TelegramPublishPayload {
  externalId?: string;
  workshopSlug?: string;
  title: string;
  craftId: CraftId;
  priceMinCop: number;
  priceLabel?: string;
  productionCostCop?: number;
  productionHours?: number;
  fabric: string;
  technique: string;
  turnaroundDays: number;
  stock?: number;
  readyToShip?: boolean;
  description: string;
  imageUrl: string;
  audioSummary?: string;
  sizes?: GarmentSize[];
  color?: GarmentColor;
  colorHex?: string;
  tags?: string[];
  hasBuiltInHanger?: boolean;
}
