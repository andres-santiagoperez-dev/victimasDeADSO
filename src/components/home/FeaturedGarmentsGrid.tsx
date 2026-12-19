"use client";

import { useState } from "react";
import { useFavorites } from "@/components/favorites/FavoritesContext";
import { GarmentDetailModal } from "@/components/rack/GarmentDetailModal";
import { GarmentCard } from "@/components/ui/GarmentCard";
import { WORKSHOP_MAP } from "@/data/catalog";
import type { Garment } from "@/types/domain";

export interface FeaturedGarmentsGridProps {
  garments: Garment[];
}

export function FeaturedGarmentsGrid({ garments }: FeaturedGarmentsGridProps) {
  const { favoriteSet, toggleFavorite } = useFavorites();
  const [selectedGarmentId, setSelectedGarmentId] = useState<string | null>(
    null,
  );

  const selectedGarment = selectedGarmentId
    ? (garments.find((garment) => garment.id === selectedGarmentId) ?? null)
    : null;

  return (
    <>
      <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {garments.map((garment, idx) => {
          const workshop = WORKSHOP_MAP.get(garment.workshopSlug);

          return (
            <GarmentCard
              key={garment.id}
              garment={garment}
              workshop={workshop}
              isFavorite={favoriteSet.has(garment.id)}
              onToggleFavorite={toggleFavorite}
              onSelectGarment={setSelectedGarmentId}
              index={idx}
              showWorkshopLink={true}
            />
          );
        })}
      </div>

      <GarmentDetailModal
        garment={selectedGarment}
        garments={garments}
        isFavorite={
          selectedGarment ? favoriteSet.has(selectedGarment.id) : false
        }
        onClose={() => setSelectedGarmentId(null)}
        onSelectGarment={setSelectedGarmentId}
        onToggleFavorite={toggleFavorite}
      />
    </>
  );
}
