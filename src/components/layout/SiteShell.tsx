"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  FavoritesProvider,
  useFavorites,
} from "@/components/favorites/FavoritesContext";
import { FavoritesDrawer } from "@/components/favorites/FavoritesDrawer";
import { EditorialFooter } from "@/components/footer/EditorialFooter";
import { GlassPillNavbar } from "@/components/navbar/GlassPillNavbar";
import type { Garment } from "@/types/domain";

export interface SiteShellProps {
  children: ReactNode;
  initialGarments: Garment[];
}

function SiteShellInner({ children, initialGarments }: SiteShellProps) {
  const [garments, setGarments] = useState<Garment[]>(initialGarments);
  const { favoriteIds, toggleFavorite, isDrawerOpen, closeDrawer } =
    useFavorites();

  useEffect(() => {
    setGarments(initialGarments);
  }, [initialGarments]);

  // Re-sync live catalog when returning to the tab so FavoritesDrawer reflects Telegram publications
  useEffect(() => {
    async function syncGarments() {
      try {
        const res = await fetch("/api/garments", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { garments?: Garment[] };
        if (Array.isArray(data.garments)) {
          setGarments(data.garments);
        }
      } catch {
        // Silent fallback to current garments list
      }
    }

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void syncGarments();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  return (
    <>
      <GlassPillNavbar />
      <div className="min-h-screen">{children}</div>
      <EditorialFooter />
      <FavoritesDrawer
        isOpen={isDrawerOpen}
        onClose={closeDrawer}
        garments={garments}
        favoriteIds={favoriteIds}
        onRemoveFavorite={toggleFavorite}
      />
    </>
  );
}

export function SiteShell({ children, initialGarments }: SiteShellProps) {
  return (
    <FavoritesProvider>
      <SiteShellInner initialGarments={initialGarments}>
        {children}
      </SiteShellInner>
    </FavoritesProvider>
  );
}
