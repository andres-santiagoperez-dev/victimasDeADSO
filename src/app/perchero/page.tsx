import { Suspense } from "react";
import type { Metadata } from "next";
import { PercheroCatalogClient } from "@/components/perchero/PercheroCatalogClient";
import { getAllGarments } from "@/lib/catalog-store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "El Perchero Vivo — HILVAN · Cartago",
  description:
    "Explora el catálogo compartido de prendas confeccionadas y bordadas por talleres verificados de Cartago. Filtra por oficio, talla, color o taller.",
};

function PercheroLoadingFallback() {
  return (
    <div className="min-h-screen bg-gallery px-4 pt-32 pb-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl animate-pulse space-y-6">
        <div className="mx-auto h-4 w-44 rounded-full bg-linen-deep" />
        <div className="mx-auto h-10 w-80 rounded-full bg-linen-deep" />
        <div className="h-36 rounded-3xl bg-linen" />
      </div>
    </div>
  );
}

export default async function PercheroPage() {
  const garments = await getAllGarments();

  return (
    <Suspense fallback={<PercheroLoadingFallback />}>
      <PercheroCatalogClient initialGarments={garments} />
    </Suspense>
  );
}
