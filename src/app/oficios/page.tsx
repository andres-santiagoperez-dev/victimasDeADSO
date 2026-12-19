import type { Metadata } from "next";
import { OficiosExperienceClient } from "@/components/oficios/OficiosExperienceClient";
import { CRAFT_MAP } from "@/data/catalog";
import { getAllGarments } from "@/lib/catalog-store";
import type { CraftId } from "@/types/domain";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Los 4 Oficios de Cartago — HILVAN · Cartago",
  description:
    "Explora los cuatro oficios textiles de Cartago: bordado y deshilado, modistería a medida, confección por lotes y arreglos con talleres verificados.",
};

interface OficiosPageProps {
  searchParams: Promise<{ oficio?: string | string[] }>;
}

export default async function OficiosPage({ searchParams }: OficiosPageProps) {
  const [garments, resolvedSearchParams] = await Promise.all([
    getAllGarments(),
    searchParams,
  ]);

  const rawOficio = Array.isArray(resolvedSearchParams.oficio)
    ? resolvedSearchParams.oficio[0]
    : resolvedSearchParams.oficio;

  const initialCraft: CraftId =
    rawOficio && CRAFT_MAP.has(rawOficio as CraftId)
      ? (rawOficio as CraftId)
      : "bordado";

  return (
    <OficiosExperienceClient garments={garments} initialCraft={initialCraft} />
  );
}
