"use client";

import {
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useFavorites } from "@/components/favorites/FavoritesContext";
import { LivingRack } from "@/components/rack/LivingRack";
import { GarmentDetailModal } from "@/components/rack/GarmentDetailModal";
import {
  CraftFilterPills,
  type CraftFilterOption,
} from "@/components/ui/CraftFilterPills";
import { GarmentCard } from "@/components/ui/GarmentCard";
import {
  GARMENT_COLORS,
  GARMENT_SIZES,
  SEED_WORKSHOPS,
  WORKSHOP_MAP,
} from "@/data/catalog";
import {
  EDITORIAL_EASE,
  INSTANT_TRANSITION,
  resolveTransition,
} from "@/lib/motion";
import { useHydratedReducedMotion } from "@/lib/useHydratedReducedMotion";
import type {
  CraftId,
  Garment,
  GarmentColor,
  GarmentSize,
} from "@/types/domain";

interface PercheroCatalogClientProps {
  initialGarments: Garment[];
}

type SortOption = "recent" | "price-asc" | "price-desc";

interface FilterState {
  oficio: CraftId | "all";
  talla: GarmentSize | null;
  color: GarmentColor | null;
  taller: string;
  entrega: boolean;
  stock: boolean;
  q: string;
}

const CRAFT_FILTER_OPTIONS: ReadonlyArray<{ id: CraftId; label: string }> = [
  { id: "bordado", label: "Bordado y Deshilado" },
  { id: "medida", label: "A Medida" },
  { id: "lotes", label: "Por Lotes" },
  { id: "arreglos", label: "Arreglos" },
];

const VALID_CRAFT_SET = new Set<CraftId>(
  CRAFT_FILTER_OPTIONS.map((option) => option.id),
);

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

const SIZE_BY_NORMALIZED = new Map<string, GarmentSize>(
  GARMENT_SIZES.map((size) => [normalizeText(size), size]),
);

const COLOR_BY_NORMALIZED = new Map<string, GarmentColor>(
  GARMENT_COLORS.map((color) => [normalizeText(color.name), color.name]),
);

function parseFiltersFromParams(
  params: Pick<URLSearchParams, "get">,
): FilterState {
  const oficioParam = params.get("oficio");
  const oficio: CraftId | "all" =
    oficioParam && VALID_CRAFT_SET.has(oficioParam as CraftId)
      ? (oficioParam as CraftId)
      : "all";

  const tallaParam = params.get("talla");
  const talla = tallaParam
    ? (SIZE_BY_NORMALIZED.get(normalizeText(tallaParam)) ?? null)
    : null;

  const colorParam = params.get("color");
  const color = colorParam
    ? (COLOR_BY_NORMALIZED.get(normalizeText(colorParam)) ?? null)
    : null;

  const tallerParam = params.get("taller");
  const taller =
    tallerParam && WORKSHOP_MAP.has(tallerParam) ? tallerParam : "all";

  const entrega = params.get("entrega") === "true";
  const stock = params.get("stock") === "true";
  const q = params.get("q") ?? "";

  return { oficio, talla, color, taller, entrega, stock, q };
}

function buildSearchString(filters: FilterState): string {
  const params = new URLSearchParams();
  if (filters.oficio !== "all") params.set("oficio", filters.oficio);
  if (filters.talla) params.set("talla", filters.talla);
  if (filters.color) params.set("color", filters.color);
  if (filters.taller !== "all") params.set("taller", filters.taller);
  if (filters.entrega) params.set("entrega", "true");
  if (filters.stock) params.set("stock", "true");
  const trimmedQ = filters.q.trim();
  if (trimmedQ) params.set("q", trimmedQ);
  return params.toString();
}

function matchesFilters(
  garment: Garment,
  filters: FilterState,
  normalizedQuery: string,
  ignoreOficio = false,
): boolean {
  if (!ignoreOficio && filters.oficio !== "all") {
    if (garment.craftId !== filters.oficio) return false;
  }
  if (filters.taller !== "all" && garment.workshopSlug !== filters.taller) {
    return false;
  }
  if (filters.entrega && !garment.readyToShip) {
    return false;
  }
  if (filters.stock && garment.stock <= 0) {
    return false;
  }
  if (filters.talla && !garment.sizes.includes(filters.talla)) {
    return false;
  }
  if (filters.color && garment.color !== filters.color) {
    return false;
  }
  if (normalizedQuery) {
    const workshop = WORKSHOP_MAP.get(garment.workshopSlug);
    const haystack = normalizeText(
      [
        garment.title,
        garment.fabric,
        garment.technique,
        garment.description,
        garment.color,
        garment.tags.join(" "),
        workshop?.name ?? "",
        workshop?.neighborhood ?? "",
      ].join(" "),
    );
    if (!haystack.includes(normalizedQuery)) {
      return false;
    }
  }
  return true;
}

const EMPTY_FILTERS: FilterState = {
  oficio: "all",
  talla: null,
  color: null,
  taller: "all",
  entrega: false,
  stock: false,
  q: "",
};

const SORT_LABELS: Record<SortOption, string> = {
  recent: "Más recientes",
  "price-asc": "Menor precio",
  "price-desc": "Mayor precio",
};

export function PercheroCatalogClient({
  initialGarments,
}: PercheroCatalogClientProps) {
  const prefersReducedMotion = useHydratedReducedMotion();
  const router = useRouter();
  const pathname = usePathname() || "/perchero";
  const searchParams = useSearchParams();
  const { favoriteSet, toggleFavorite } = useFavorites();

  const searchParamsKey = searchParams.toString();
  const [garments, setGarments] = useState<Garment[]>(initialGarments);
  const [filters, setFilters] = useState<FilterState>(() =>
    parseFiltersFromParams(searchParams),
  );
  const [sortBy, setSortBy] = useState<SortOption>("recent");
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [highlightedId, setHighlightedId] = useState<string | null>(
    () => initialGarments[0]?.id ?? null,
  );
  const [selectedGarmentId, setSelectedGarmentId] = useState<string | null>(
    null,
  );

  const lastSyncedQueryRef = useRef<string>(searchParamsKey);

  useEffect(() => {
    setGarments(initialGarments);
  }, [initialGarments]);

  useEffect(() => {
    let active = true;

    async function syncGarments() {
      try {
        const res = await fetch("/api/garments", { cache: "no-store" });
        if (!res.ok || !active) return;
        const data = (await res.json()) as { garments?: Garment[] };
        if (active && Array.isArray(data.garments)) {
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
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  // Sync external URL navigation (back/forward or navbar link clicks) into state
  useEffect(() => {
    if (searchParamsKey === lastSyncedQueryRef.current) {
      return;
    }
    lastSyncedQueryRef.current = searchParamsKey;
    setFilters(parseFiltersFromParams(new URLSearchParams(searchParamsKey)));
  }, [searchParamsKey]);

  const replaceUrl = useCallback(
    (nextFilters: FilterState) => {
      const nextQuery = buildSearchString(nextFilters);
      if (nextQuery === lastSyncedQueryRef.current) {
        return;
      }
      lastSyncedQueryRef.current = nextQuery;
      const target = nextQuery ? `${pathname}?${nextQuery}` : pathname;
      startTransition(() => {
        router.replace(target, { scroll: false });
      });
    },
    [pathname, router],
  );

  const updateFilters = useCallback(
    (updater: (prev: FilterState) => FilterState) => {
      setFilters((prev) => updater(prev));
    },
    [],
  );

  // Debounce URL sync for search input typing
  useEffect(() => {
    const timer = window.setTimeout(() => {
      replaceUrl(filters);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [filters, replaceUrl]);

  const normalizedQuery = useMemo(
    () => normalizeText(filters.q),
    [filters.q],
  );

  // Compute live facet counts for Oficio pills under all other active filters
  const oficioCounts = useMemo(() => {
    const byCraft: Record<CraftId, number> = {
      bordado: 0,
      medida: 0,
      lotes: 0,
      arreglos: 0,
    };
    let allCount = 0;

    for (const garment of garments) {
      if (matchesFilters(garment, filters, normalizedQuery, true)) {
        allCount += 1;
        byCraft[garment.craftId] += 1;
      }
    }

    return { all: allCount, byCraft };
  }, [garments, filters, normalizedQuery]);

  const craftPillOptions = useMemo<CraftFilterOption[]>(
    () => [
      { id: "all", label: "Todos", count: oficioCounts.all },
      ...CRAFT_FILTER_OPTIONS.map((option) => ({
        id: option.id,
        label: option.label,
        count: oficioCounts.byCraft[option.id],
      })),
    ],
    [oficioCounts],
  );

  const filteredGarments = useMemo(() => {
    const matched = garments.filter((garment) =>
      matchesFilters(garment, filters, normalizedQuery, false),
    );

    if (sortBy === "price-asc") {
      return [...matched].sort((a, b) => a.priceMinCop - b.priceMinCop);
    }
    if (sortBy === "price-desc") {
      return [...matched].sort((a, b) => b.priceMinCop - a.priceMinCop);
    }
    return [...matched].sort(
      (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
    );
  }, [garments, filters, normalizedQuery, sortBy]);

  const selectedGarment = selectedGarmentId
    ? (garments.find((garment) => garment.id === selectedGarmentId) ?? null)
    : null;

  const secondaryFilterCount =
    (filters.q.trim().length > 0 ? 1 : 0) +
    (filters.taller !== "all" ? 1 : 0) +
    (filters.talla !== null ? 1 : 0) +
    (filters.color !== null ? 1 : 0) +
    (filters.entrega ? 1 : 0) +
    (filters.stock ? 1 : 0) +
    (sortBy !== "recent" ? 1 : 0);

  const hasActiveFilters =
    filters.oficio !== "all" || secondaryFilterCount > 0;

  const selectedWorkshopName =
    filters.taller !== "all"
      ? (WORKSHOP_MAP.get(filters.taller)?.name ?? filters.taller)
      : null;

  const handleClearFilters = useCallback(() => {
    setFilters(EMPTY_FILTERS);
    setSortBy("recent");
    replaceUrl(EMPTY_FILTERS);
  }, [replaceUrl]);

  useEffect(() => {
    if (filteredGarments.length === 0) {
      return;
    }
    const stillPresent = filteredGarments.some(
      (garment) => garment.id === highlightedId,
    );
    if (!stillPresent) {
      setHighlightedId(filteredGarments[0]?.id ?? null);
    }
  }, [filteredGarments, highlightedId]);

  const panelTransition = prefersReducedMotion
    ? INSTANT_TRANSITION
    : { duration: 0.32, ease: EDITORIAL_EASE };

  return (
    <div className="min-h-screen bg-gallery text-ink">
      {/* Top Editorial Header + Filter Bar */}
      <section className="bg-gallery px-4 pt-28 pb-4 sm:px-6 sm:pt-32 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <header className="mx-auto max-w-2xl text-center">
            <div className="inline-flex items-center gap-3">
              <span className="h-px w-8 bg-gold" aria-hidden="true" />
              <p className="text-xs font-semibold tracking-[0.22em] text-ink-muted uppercase">
                EL PERCHERO VIVO
              </p>
            </div>
            <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl lg:text-[3.35rem]">
              Cada prenda,{" "}
              <span className="bg-gradient-to-r from-gold via-[#A94A34] to-crimson bg-clip-text text-transparent">
                en el perchero.
              </span>
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-base">
              Prendas reales de talleres verificados de Cartago, colgadas en el
              riel.
            </p>
          </header>

          <div className="mt-8">
            <CraftFilterPills
              options={craftPillOptions}
              activeId={filters.oficio}
              onSelect={(id) =>
                updateFilters((prev) => ({
                  ...prev,
                  oficio:
                    id === "all"
                      ? "all"
                      : prev.oficio === id
                        ? "all"
                        : (id as CraftId),
                }))
              }
              layoutGroupId="perchero-craft-pills"
            />
          </div>

          <div className="mx-auto mt-5 flex max-w-6xl flex-wrap items-center justify-center gap-3 px-1 text-xs font-medium text-ink-muted sm:justify-between sm:text-sm">
            <p>
              Mostrando{" "}
              <span className="font-semibold text-ink">
                {filteredGarments.length}
              </span>{" "}
              de{" "}
              <span className="font-semibold text-ink">
                {garments.length}
              </span>{" "}
              prendas
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                data-testid="advanced-filters-toggle"
                aria-expanded={advancedOpen}
                aria-controls="advanced-filters-panel"
                onClick={() => setAdvancedOpen((open) => !open)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border-warm bg-white px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-gold"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Filtros avanzados</span>
                {secondaryFilterCount > 0 ? (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-crimson px-1.5 text-[11px] font-bold text-white tabular-nums">
                    {secondaryFilterCount}
                  </span>
                ) : null}
              </button>

              {hasActiveFilters ? (
                <button
                  type="button"
                  data-testid="clear-filters-btn"
                  onClick={handleClearFilters}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border-warm bg-white px-3.5 py-1.5 text-xs font-semibold text-crimson transition-colors hover:border-crimson hover:bg-linen"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Limpiar filtros</span>
                </button>
              ) : null}
            </div>
          </div>

          {secondaryFilterCount > 0 ? (
            <div
              data-testid="active-filter-chips"
              className="mx-auto mt-4 flex max-w-6xl flex-wrap items-center justify-center gap-2"
            >
              {filters.q.trim() ? (
                <button
                  type="button"
                  onClick={() =>
                    updateFilters((prev) => ({ ...prev, q: "" }))
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border-warm bg-linen px-3 py-1 text-xs font-semibold text-ink transition-colors hover:border-crimson"
                >
                  <span>Búsqueda: {filters.q.trim()}</span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ) : null}
              {selectedWorkshopName ? (
                <button
                  type="button"
                  onClick={() =>
                    updateFilters((prev) => ({ ...prev, taller: "all" }))
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border-warm bg-linen px-3 py-1 text-xs font-semibold text-ink transition-colors hover:border-crimson"
                >
                  <span>Taller: {selectedWorkshopName}</span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ) : null}
              {filters.talla ? (
                <button
                  type="button"
                  onClick={() =>
                    updateFilters((prev) => ({ ...prev, talla: null }))
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border-warm bg-linen px-3 py-1 text-xs font-semibold text-ink transition-colors hover:border-crimson"
                >
                  <span>Talla: {filters.talla}</span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ) : null}
              {filters.color ? (
                <button
                  type="button"
                  onClick={() =>
                    updateFilters((prev) => ({ ...prev, color: null }))
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border-warm bg-linen px-3 py-1 text-xs font-semibold text-ink transition-colors hover:border-crimson"
                >
                  <span>Color: {filters.color}</span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ) : null}
              {filters.entrega ? (
                <button
                  type="button"
                  onClick={() =>
                    updateFilters((prev) => ({ ...prev, entrega: false }))
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border-warm bg-linen px-3 py-1 text-xs font-semibold text-ink transition-colors hover:border-crimson"
                >
                  <span>Entrega inmediata</span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ) : null}
              {filters.stock ? (
                <button
                  type="button"
                  onClick={() =>
                    updateFilters((prev) => ({ ...prev, stock: false }))
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border-warm bg-linen px-3 py-1 text-xs font-semibold text-ink transition-colors hover:border-crimson"
                >
                  <span>Con stock</span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ) : null}
              {sortBy !== "recent" ? (
                <button
                  type="button"
                  onClick={() => setSortBy("recent")}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border-warm bg-linen px-3 py-1 text-xs font-semibold text-ink transition-colors hover:border-crimson"
                >
                  <span>Orden: {SORT_LABELS[sortBy]}</span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          ) : null}

          <AnimatePresence initial={false}>
            {advancedOpen ? (
              <motion.div
                id="advanced-filters-panel"
                data-testid="advanced-filters-panel"
                initial={
                  prefersReducedMotion
                    ? { opacity: 1, y: 0 }
                    : { opacity: 0, y: -8 }
                }
                animate={{ opacity: 1, y: 0 }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 1, y: 0 }
                    : { opacity: 0, y: -8 }
                }
                transition={panelTransition}
                className="mx-auto mt-4 max-w-6xl overflow-hidden rounded-3xl border border-border-warm bg-linen/85 p-4 shadow-xs sm:p-6"
              >
                <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                  <div className="relative md:col-span-4">
                    <label htmlFor="perchero-search" className="sr-only">
                      Buscar prenda, tela o técnica
                    </label>
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted"
                      aria-hidden="true"
                    />
                    <input
                      id="perchero-search"
                      data-testid="filter-search"
                      type="search"
                      value={filters.q}
                      onChange={(event) =>
                        updateFilters((prev) => ({
                          ...prev,
                          q: event.target.value,
                        }))
                      }
                      placeholder="Buscar prenda, tela o técnica..."
                      className="w-full rounded-full border border-border-warm bg-white py-2.5 pr-9 pl-10 text-sm text-ink placeholder:text-ink-muted/80 focus:border-crimson focus:outline-none"
                    />
                    {filters.q ? (
                      <button
                        type="button"
                        onClick={() =>
                          updateFilters((prev) => ({ ...prev, q: "" }))
                        }
                        aria-label="Limpiar búsqueda"
                        className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer rounded-full p-1 text-ink-muted transition-colors hover:bg-linen hover:text-ink"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>

                  <div className="md:col-span-3">
                    <label htmlFor="perchero-workshop" className="sr-only">
                      Filtrar por taller
                    </label>
                    <select
                      id="perchero-workshop"
                      data-testid="filter-workshop"
                      value={filters.taller}
                      onChange={(event) =>
                        updateFilters((prev) => ({
                          ...prev,
                          taller: event.target.value,
                        }))
                      }
                      className="w-full cursor-pointer rounded-full border border-border-warm bg-white px-4 py-2.5 text-sm font-medium text-ink focus:border-crimson focus:outline-none"
                    >
                      <option value="all">Todos los talleres</option>
                      {SEED_WORKSHOPS.map((workshop) => (
                        <option key={workshop.id} value={workshop.slug}>
                          {workshop.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label htmlFor="perchero-sort" className="sr-only">
                      Ordenar prendas
                    </label>
                    <select
                      id="perchero-sort"
                      data-testid="filter-sort"
                      value={sortBy}
                      onChange={(event) =>
                        setSortBy(event.target.value as SortOption)
                      }
                      className="w-full cursor-pointer rounded-full border border-border-warm bg-white px-4 py-2.5 text-sm font-medium text-ink focus:border-crimson focus:outline-none"
                    >
                      <option value="recent">Más recientes</option>
                      <option value="price-asc">Menor precio</option>
                      <option value="price-desc">Mayor precio</option>
                    </select>
                  </div>

                  <div className="flex gap-2 md:col-span-3">
                    <button
                      type="button"
                      data-testid="filter-ready"
                      onClick={() =>
                        updateFilters((prev) => ({
                          ...prev,
                          entrega: !prev.entrega,
                        }))
                      }
                      aria-pressed={filters.entrega}
                      className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3 py-2.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                        filters.entrega
                          ? "border-crimson bg-crimson text-white shadow-xs"
                          : "border-border-warm bg-white text-ink hover:border-gold"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${
                          filters.entrega ? "bg-white" : "bg-whatsapp"
                        }`}
                        aria-hidden="true"
                      />
                      <span>Inmediata</span>
                    </button>
                    <button
                      type="button"
                      data-testid="filter-in-stock"
                      onClick={() =>
                        updateFilters((prev) => ({
                          ...prev,
                          stock: !prev.stock,
                        }))
                      }
                      aria-pressed={filters.stock}
                      className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3 py-2.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                        filters.stock
                          ? "border-crimson bg-crimson text-white shadow-xs"
                          : "border-border-warm bg-white text-ink hover:border-gold"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${
                          filters.stock ? "bg-white" : "bg-gold"
                        }`}
                        aria-hidden="true"
                      />
                      <span>Con stock</span>
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex flex-col gap-3 border-t border-border-warm/80 pt-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-[11px] font-semibold tracking-[0.14em] text-ink-muted uppercase">
                      Talla
                    </span>
                    {GARMENT_SIZES.map((size) => {
                      const isActive = filters.talla === size;
                      return (
                        <button
                          key={size}
                          type="button"
                          data-testid={`filter-size-${size}`}
                          onClick={() =>
                            updateFilters((prev) => ({
                              ...prev,
                              talla: prev.talla === size ? null : size,
                            }))
                          }
                          aria-pressed={isActive}
                          className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                            isActive
                              ? "border-ink bg-ink text-white"
                              : "border-border-warm bg-white text-ink hover:border-gold"
                          }`}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-[11px] font-semibold tracking-[0.14em] text-ink-muted uppercase">
                      Color
                    </span>
                    {GARMENT_COLORS.map((colorOption) => {
                      const isActive = filters.color === colorOption.name;
                      return (
                        <button
                          key={colorOption.name}
                          type="button"
                          data-testid={`filter-color-${colorOption.name}`}
                          onClick={() =>
                            updateFilters((prev) => ({
                              ...prev,
                              color:
                                prev.color === colorOption.name
                                  ? null
                                  : colorOption.name,
                            }))
                          }
                          aria-pressed={isActive}
                          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                            isActive
                              ? "border-crimson bg-crimson/10 font-semibold text-crimson"
                              : "border-border-warm bg-white text-ink hover:border-gold"
                          }`}
                        >
                          <span
                            className="h-3 w-3 shrink-0 rounded-full border border-ink/20"
                            style={{ backgroundColor: colorOption.hex }}
                            aria-hidden="true"
                          />
                          <span>{colorOption.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </section>

      {filteredGarments.length > 0 ? (
        <>
          <section
            aria-label="Vista rápida en el perchero cromado"
            className="overflow-hidden bg-gallery pt-2 pb-10"
          >
            <LivingRack
              garments={filteredGarments}
              favorites={favoriteSet}
              onToggleFavorite={toggleFavorite}
              highlightedId={highlightedId}
              onHighlightChange={setHighlightedId}
              onOpenGarment={setSelectedGarmentId}
              manageModal={false}
              onResetFilters={handleClearFilters}
              totalCatalogCount={garments.length}
            />
          </section>

          {/* Part B — Cúmulo Completo en Cuadrícula Editorial */}
          <section
            aria-label="Cúmulo completo de prendas"
            className="border-t border-border-warm/80 bg-linen/45 px-4 py-14 sm:px-6 lg:px-8"
          >
            <div className="mx-auto max-w-7xl">
              <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold tracking-[0.18em] text-ink-muted uppercase">
                    Archivo vivo de talleres
                  </p>
                  <h2 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                    Todas las prendas disponibles
                  </h2>
                </div>
                <p className="text-xs font-medium text-ink-muted sm:text-sm">
                  {filteredGarments.length}{" "}
                  {filteredGarments.length === 1
                    ? "pieza curada"
                    : "piezas curadas"}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                <AnimatePresence mode="popLayout">
                  {filteredGarments.map((garment, index) => {
                    const workshop = WORKSHOP_MAP.get(garment.workshopSlug);

                    return (
                      <motion.div
                        key={garment.id}
                        layout={!prefersReducedMotion}
                        exit={
                          prefersReducedMotion
                            ? undefined
                            : { opacity: 0, scale: 0.96 }
                        }
                        transition={resolveTransition(prefersReducedMotion, {
                          duration: 0.24,
                          ease: EDITORIAL_EASE,
                        })}
                      >
                        <GarmentCard
                          garment={garment}
                          workshop={workshop}
                          isFavorite={favoriteSet.has(garment.id)}
                          onToggleFavorite={toggleFavorite}
                          onSelectGarment={setSelectedGarmentId}
                          index={index}
                          showWorkshopLink={true}
                        />
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </div>
          </section>
        </>
      ) : (
        /* Clean empty state */
        <section className="px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-lg rounded-3xl border border-border-warm bg-linen/80 px-6 py-12 text-center">
            <p className="text-xs font-semibold tracking-[0.18em] text-ink-muted uppercase">
              Sin coincidencias
            </p>
            <h2 className="mt-2 text-xl font-bold text-ink">
              Ninguna prenda coincide con estos filtros
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              Prueba ajustando la talla, el color o el término de búsqueda para
              ver todas las piezas disponibles en Cartago.
            </p>
            <button
              type="button"
              onClick={handleClearFilters}
              className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-full bg-crimson px-6 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-crimson-dark"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span>Limpiar todos los filtros</span>
            </button>
          </div>
        </section>
      )}

      <GarmentDetailModal
        garment={selectedGarment}
        garments={filteredGarments}
        isFavorite={
          selectedGarment ? favoriteSet.has(selectedGarment.id) : false
        }
        onClose={() => setSelectedGarmentId(null)}
        onSelectGarment={(garmentId) => {
          setSelectedGarmentId(garmentId);
          setHighlightedId(garmentId);
        }}
        onToggleFavorite={toggleFavorite}
      />
    </div>
  );
}
