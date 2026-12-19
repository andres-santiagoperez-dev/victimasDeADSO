"use client";

import {
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  CheckCircle2,
  Heart,
  MessageCircle,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { useFavorites } from "@/components/favorites/FavoritesContext";
import { GarmentDetailModal } from "@/components/rack/GarmentDetailModal";
import {
  CRAFT_MAP,
  GARMENT_COLORS,
  GARMENT_SIZES,
  SEED_WORKSHOPS,
  WORKSHOP_MAP,
} from "@/data/catalog";
import { buildGarmentInquiryUrl } from "@/lib/whatsapp";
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
  const q = params.get("q") ?? "";

  return { oficio, talla, color, taller, entrega, q };
}

function buildSearchString(filters: FilterState): string {
  const params = new URLSearchParams();
  if (filters.oficio !== "all") params.set("oficio", filters.oficio);
  if (filters.talla) params.set("talla", filters.talla);
  if (filters.color) params.set("color", filters.color);
  if (filters.taller !== "all") params.set("taller", filters.taller);
  if (filters.entrega) params.set("entrega", "true");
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
  q: "",
};

export function PercheroCatalogClient({
  initialGarments,
}: PercheroCatalogClientProps) {
  const prefersReducedMotion = useReducedMotion();
  const router = useRouter();
  const pathname = usePathname() || "/perchero";
  const searchParams = useSearchParams();
  const { favoriteSet, toggleFavorite } = useFavorites();

  const searchParamsKey = searchParams.toString();
  const [filters, setFilters] = useState<FilterState>(() =>
    parseFiltersFromParams(searchParams),
  );
  const [sortBy, setSortBy] = useState<SortOption>("recent");
  const [highlightedId, setHighlightedId] = useState<string | null>(
    () => initialGarments[0]?.id ?? null,
  );
  const [selectedGarmentId, setSelectedGarmentId] = useState<string | null>(
    null,
  );

  const lastSyncedQueryRef = useRef<string>(searchParamsKey);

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
    (updater: (prev: FilterState) => FilterState, syncImmediately = true) => {
      setFilters((prev) => {
        const next = updater(prev);
        if (syncImmediately) {
          replaceUrl(next);
        }
        return next;
      });
    },
    [replaceUrl],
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

    for (const garment of initialGarments) {
      if (matchesFilters(garment, filters, normalizedQuery, true)) {
        allCount += 1;
        byCraft[garment.craftId] += 1;
      }
    }

    return { all: allCount, byCraft };
  }, [initialGarments, filters, normalizedQuery]);

  const filteredGarments = useMemo(() => {
    const matched = initialGarments.filter((garment) =>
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
  }, [initialGarments, filters, normalizedQuery, sortBy]);

  const rackGarments = useMemo(
    () => filteredGarments.slice(0, 8),
    [filteredGarments],
  );

  const highlightedGarment =
    rackGarments.find((garment) => garment.id === highlightedId) ??
    rackGarments[0] ??
    null;

  const highlightedWorkshop = highlightedGarment
    ? WORKSHOP_MAP.get(highlightedGarment.workshopSlug)
    : undefined;

  const highlightedWhatsappUrl =
    highlightedGarment && highlightedWorkshop
      ? buildGarmentInquiryUrl(highlightedGarment, highlightedWorkshop)
      : null;

  const isHighlightedFavorite = highlightedGarment
    ? favoriteSet.has(highlightedGarment.id)
    : false;

  const selectedGarment = selectedGarmentId
    ? (initialGarments.find((garment) => garment.id === selectedGarmentId) ??
      null)
    : null;

  const hasActiveFilters =
    filters.oficio !== "all" ||
    filters.talla !== null ||
    filters.color !== null ||
    filters.taller !== "all" ||
    filters.entrega ||
    filters.q.trim().length > 0;

  const handleClearFilters = useCallback(() => {
    setFilters(EMPTY_FILTERS);
    replaceUrl(EMPTY_FILTERS);
  }, [replaceUrl]);

  return (
    <div className="min-h-screen bg-gallery text-ink">
      {/* Top Editorial Header + Filter Bar */}
      <section className="bg-gallery px-4 pt-28 pb-8 sm:px-6 sm:pt-32 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <header className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold tracking-[0.22em] text-ink-muted uppercase">
              Catálogo compartido de Cartago
            </p>
            <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl lg:text-[3.35rem]">
              Cada prenda,{" "}
              <span className="bg-gradient-to-r from-gold via-[#A94A34] to-crimson bg-clip-text text-transparent">
                en el perchero.
              </span>
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-base">
              Explora el cúmulo vivo de prendas creadas por costureras
              verificadas y filtra por oficio, talla, color o taller.
            </p>
          </header>

          {/* Editorial Filter Bar */}
          <div
            aria-label="Filtros del catálogo"
            className="mx-auto mt-9 max-w-6xl rounded-3xl border border-border-warm bg-linen/85 p-4 shadow-xs sm:p-6"
          >
            {/* Row 1: Search, Workshop, Sort, Immediate Delivery */}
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
                  type="search"
                  value={filters.q}
                  onChange={(event) =>
                    updateFilters(
                      (prev) => ({ ...prev, q: event.target.value }),
                      false,
                    )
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

              <div className="md:col-span-3">
                <button
                  type="button"
                  onClick={() =>
                    updateFilters((prev) => ({
                      ...prev,
                      entrega: !prev.entrega,
                    }))
                  }
                  aria-pressed={filters.entrega}
                  className={`inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-xs font-semibold whitespace-nowrap transition-colors sm:text-sm ${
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
                  <span>Entrega inmediata</span>
                </button>
              </div>
            </div>

            {/* Row 2: Oficio filter pills with live counts */}
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border-warm/80 pt-4">
              <span className="mr-1 text-[11px] font-semibold tracking-[0.14em] text-ink-muted uppercase">
                Oficio
              </span>

              <button
                type="button"
                onClick={() =>
                  updateFilters((prev) => ({ ...prev, oficio: "all" }))
                }
                aria-pressed={filters.oficio === "all"}
                className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                  filters.oficio === "all"
                    ? "border-crimson bg-crimson text-white shadow-xs"
                    : "border-border-warm bg-white text-ink hover:border-gold"
                }`}
              >
                Todos{" "}
                <span
                  className={
                    filters.oficio === "all"
                      ? "text-white/80"
                      : "text-ink-muted"
                  }
                >
                  ({oficioCounts.all})
                </span>
              </button>

              {CRAFT_FILTER_OPTIONS.map((option) => {
                const isActive = filters.oficio === option.id;
                const count = oficioCounts.byCraft[option.id];
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() =>
                      updateFilters((prev) => ({
                        ...prev,
                        oficio: prev.oficio === option.id ? "all" : option.id,
                      }))
                    }
                    aria-pressed={isActive}
                    className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                      isActive
                        ? "border-crimson bg-crimson text-white shadow-xs"
                        : "border-border-warm bg-white text-ink hover:border-gold"
                    }`}
                  >
                    {option.label}{" "}
                    <span
                      className={isActive ? "text-white/80" : "text-ink-muted"}
                    >
                      ({count})
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Row 3: Talla + Color filter chips */}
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
          </div>

          {/* Summary bar below filter bar */}
          <div className="mx-auto mt-4 flex max-w-6xl flex-wrap items-center justify-between gap-2 px-1 text-xs font-medium text-ink-muted sm:text-sm">
            <p>
              Mostrando{" "}
              <span className="font-semibold text-ink">
                {filteredGarments.length}
              </span>{" "}
              de{" "}
              <span className="font-semibold text-ink">
                {initialGarments.length}
              </span>{" "}
              prendas
            </p>

            {hasActiveFilters ? (
              <button
                type="button"
                onClick={handleClearFilters}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border-warm bg-white px-3.5 py-1.5 text-xs font-semibold text-crimson transition-colors hover:border-crimson hover:bg-linen"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Limpiar filtros</span>
              </button>
            ) : null}
          </div>
        </div>
      </section>

      {filteredGarments.length > 0 ? (
        <>
          {/* Part A — Perchero Cromado Interactivo (Vista rápida en barra) */}
          <section
            aria-label="Vista rápida en el perchero cromado"
            className="overflow-hidden bg-gallery pt-6 pb-14"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="mb-5 flex items-center justify-between px-2 text-[11px] font-semibold tracking-[0.18em] text-ink-muted uppercase">
                <span>Perchero rápido</span>
                <span>
                  {filteredGarments.length > 8
                    ? `Primeras ${rackGarments.length} de ${filteredGarments.length}`
                    : `${rackGarments.length} ${rackGarments.length === 1 ? "prenda" : "prendas"} en barra`}
                </span>
              </div>

              {/* Metallic Chrome Rod with polished end-caps */}
              <div className="relative mx-auto max-w-6xl px-3">
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 left-0 z-10 h-5 w-3.5 -translate-y-1/2 rounded-full border border-[#8E8A84] bg-gradient-to-b from-[#F5F4F1] via-[#C3BFB9] to-[#74706A] shadow-sm"
                />
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 right-0 z-10 h-5 w-3.5 -translate-y-1/2 rounded-full border border-[#8E8A84] bg-gradient-to-b from-[#F5F4F1] via-[#C3BFB9] to-[#74706A] shadow-sm"
                />
                <div
                  aria-hidden="true"
                  className="relative h-2 w-full rounded-full bg-gradient-to-b from-[#ECEAE6] via-[#B8B4AE] to-[#7F7B75] shadow-md"
                >
                  <div className="absolute inset-x-4 top-[1px] h-[1px] rounded-full bg-white/75" />
                </div>
              </div>

              {/* Hangers hung underneath the rod */}
              <div className="mx-auto flex max-w-6xl snap-x items-start justify-start gap-2 overflow-x-auto px-5 pt-1 pb-6 sm:gap-3 lg:justify-center">
                <AnimatePresence mode="popLayout">
                  {rackGarments.map((garment) => {
                    const isFeatured = highlightedGarment?.id === garment.id;
                    return (
                      <motion.button
                        key={garment.id}
                        layout={!prefersReducedMotion}
                        type="button"
                        onMouseEnter={() => setHighlightedId(garment.id)}
                        onFocus={() => setHighlightedId(garment.id)}
                        onClick={() => {
                          setHighlightedId(garment.id);
                          setSelectedGarmentId(garment.id);
                        }}
                        aria-label={`Ver detalle de ${garment.title}, ${garment.priceLabel}`}
                        initial={
                          prefersReducedMotion
                            ? { opacity: 1 }
                            : { opacity: 0, y: 12, scale: 0.94 }
                        }
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, scale: 0.9 }
                        }
                        transition={{
                          duration: prefersReducedMotion ? 0.01 : 0.25,
                        }}
                        className={`group relative flex w-32 shrink-0 snap-center cursor-pointer flex-col items-center rounded-2xl pt-0 pb-3 transition-all duration-300 focus-visible:outline-2 focus-visible:outline-crimson sm:w-36 lg:w-32 xl:w-36 ${
                          isFeatured
                            ? "z-10 mx-1 -translate-y-1 scale-110 opacity-100 sm:mx-2"
                            : "opacity-90 hover:opacity-100"
                        }`}
                      >
                        {garment.source === "telegram" ? (
                          <span className="absolute top-2 left-1/2 z-20 inline-flex -translate-x-1/2 items-center gap-1 rounded-full border border-gold/45 bg-white/95 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide whitespace-nowrap text-crimson shadow-xs">
                            <Sparkles
                              className="h-2.5 w-2.5 text-gold"
                              aria-hidden="true"
                            />
                            Nuevo · Telegram
                          </span>
                        ) : null}

                        <div className="relative flex h-44 w-full items-start justify-center sm:h-52 xl:h-56">
                          <img
                            src={garment.image}
                            alt={garment.title}
                            draggable={false}
                            className="h-full w-full object-contain object-top mix-blend-multiply select-none"
                          />
                        </div>
                      </motion.button>
                    );
                  })}
                </AnimatePresence>
              </div>

              {/* Compact Spotlight Bar */}
              {highlightedGarment && highlightedWorkshop ? (
                <div className="mx-auto mt-1 max-w-2xl rounded-2xl border border-border-warm/80 bg-linen/60 px-5 py-4 text-center">
                  <p className="text-xs font-bold tracking-[0.16em] text-ink uppercase sm:text-sm">
                    {highlightedGarment.title}{" "}
                    <span className="mx-1 text-ink-muted">·</span>{" "}
                    <span className="text-gold">
                      {highlightedGarment.priceLabel}
                    </span>
                  </p>

                  <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5 text-xs text-ink-muted sm:text-sm">
                    <Link
                      href={`/talleres/${highlightedWorkshop.slug}`}
                      className="inline-flex items-center gap-1 font-semibold text-ink underline-offset-4 hover:text-crimson hover:underline"
                    >
                      <span>{highlightedWorkshop.name}</span>
                      {highlightedWorkshop.verified ? (
                        <CheckCircle2
                          className="h-4 w-4 text-whatsapp"
                          aria-label="Taller verificado"
                        />
                      ) : null}
                    </Link>
                    <span>·</span>
                    <span>
                      Barrio {highlightedWorkshop.neighborhood},{" "}
                      {highlightedWorkshop.city}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                    {highlightedWhatsappUrl ? (
                      <a
                        href={highlightedWhatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-full bg-whatsapp px-5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-whatsapp-hover sm:text-sm"
                      >
                        <MessageCircle className="h-4 w-4" aria-hidden="true" />
                        <span>Cotizar por WhatsApp</span>
                      </a>
                    ) : null}

                    <button
                      type="button"
                      onClick={() =>
                        setSelectedGarmentId(highlightedGarment.id)
                      }
                      className="cursor-pointer rounded-full border border-border-warm bg-white px-5 py-2 text-xs font-semibold text-ink transition-colors hover:border-gold sm:text-sm"
                    >
                      Ver detalle
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleFavorite(highlightedGarment.id)}
                      aria-pressed={isHighlightedFavorite}
                      aria-label={
                        isHighlightedFavorite
                          ? `Quitar ${highlightedGarment.title} de guardados`
                          : `Guardar ${highlightedGarment.title}`
                      }
                      className={`inline-flex cursor-pointer items-center justify-center rounded-full border p-2 transition-colors ${
                        isHighlightedFavorite
                          ? "border-crimson bg-crimson/10 text-crimson"
                          : "border-border-warm bg-white text-ink-muted hover:border-gold hover:text-ink"
                      }`}
                    >
                      <Heart
                        className={`h-4 w-4 ${
                          isHighlightedFavorite
                            ? "fill-crimson text-crimson"
                            : ""
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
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
                {filteredGarments.map((garment) => {
                  const workshop = WORKSHOP_MAP.get(garment.workshopSlug);
                  const craft = CRAFT_MAP.get(garment.craftId);
                  const isFavorite = favoriteSet.has(garment.id);
                  const whatsappUrl = workshop
                    ? buildGarmentInquiryUrl(garment, workshop)
                    : null;

                  return (
                    <article
                      key={garment.id}
                      className="flex flex-col overflow-hidden rounded-2xl border border-border-warm bg-white transition-colors hover:border-gold/70"
                    >
                      {/* Clean pure-white top stage */}
                      <div className="relative aspect-[4/5] w-full overflow-hidden border-b border-border-warm/60 bg-gallery p-4">
                        {/* Top-left badge */}
                        <div className="pointer-events-none absolute top-3 left-3 z-10">
                          {garment.source === "telegram" ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-gold/45 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-crimson shadow-xs">
                              <Sparkles
                                className="h-3 w-3 text-gold"
                                aria-hidden="true"
                              />
                              Nuevo · Telegram
                            </span>
                          ) : garment.readyToShip ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-border-warm bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-ink shadow-xs">
                              <span
                                className="h-1.5 w-1.5 rounded-full bg-whatsapp"
                                aria-hidden="true"
                              />
                              Entrega inmediata
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full border border-border-warm bg-linen/95 px-2.5 py-1 text-[11px] font-medium text-ink-muted">
                              En {garment.turnaroundDays} días
                            </span>
                          )}
                        </div>

                        {/* Top-right favorite heart */}
                        <button
                          type="button"
                          onClick={() => toggleFavorite(garment.id)}
                          aria-pressed={isFavorite}
                          aria-label={
                            isFavorite
                              ? `Quitar ${garment.title} de guardados`
                              : `Guardar ${garment.title}`
                          }
                          className={`absolute top-3 right-3 z-10 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-colors ${
                            isFavorite
                              ? "border-crimson bg-crimson/10 text-crimson"
                              : "border-border-warm bg-white/95 text-ink-muted hover:border-gold hover:text-ink"
                          }`}
                        >
                          <Heart
                            className={`h-4 w-4 ${
                              isFavorite ? "fill-crimson text-crimson" : ""
                            }`}
                            aria-hidden="true"
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedGarmentId(garment.id)}
                          aria-label={`Abrir detalle de ${garment.title}`}
                          className="flex h-full w-full cursor-pointer items-center justify-center focus-visible:outline-2 focus-visible:outline-crimson"
                        >
                          <img
                            src={garment.image}
                            alt={garment.title}
                            loading="lazy"
                            draggable={false}
                            className="h-full w-full object-contain mix-blend-multiply transition-transform duration-300 hover:scale-[1.03] select-none"
                          />
                        </button>
                      </div>

                      {/* Card body */}
                      <div className="flex flex-1 flex-col p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                            <span
                              className="h-3 w-3 shrink-0 rounded-full border border-ink/20"
                              style={{ backgroundColor: garment.colorHex }}
                              aria-hidden="true"
                            />
                            <span>{garment.color}</span>
                          </span>

                          {craft ? (
                            <span className="rounded-full bg-linen px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted">
                              {craft.shortName}
                            </span>
                          ) : null}
                        </div>

                        <h3 className="mt-2 line-clamp-2 text-base font-bold leading-snug text-ink">
                          <button
                            type="button"
                            onClick={() => setSelectedGarmentId(garment.id)}
                            className="cursor-pointer text-left transition-colors hover:text-crimson focus-visible:outline-2 focus-visible:outline-crimson"
                          >
                            {garment.title}
                          </button>
                        </h3>

                        <p className="mt-1 text-base font-extrabold tracking-wide text-crimson">
                          {garment.priceLabel}
                        </p>

                        {/* Compact size pills */}
                        {garment.sizes.length > 0 ? (
                          <div
                            className="mt-2.5 flex flex-wrap gap-1"
                            aria-label="Tallas disponibles"
                          >
                            {garment.sizes.map((size) => (
                              <span
                                key={size}
                                className="rounded-md border border-border-warm bg-linen/70 px-2 py-0.5 text-[11px] font-semibold text-ink"
                              >
                                {size}
                              </span>
                            ))}
                          </div>
                        ) : null}

                        {/* Verified workshop link */}
                        {workshop ? (
                          <div className="mt-3">
                            <Link
                              href={`/talleres/${workshop.slug}`}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted transition-colors hover:text-crimson"
                            >
                              <span>{workshop.name}</span>
                              {workshop.verified ? (
                                <CheckCircle2
                                  className="h-3.5 w-3.5 shrink-0 text-whatsapp"
                                  aria-label="Taller verificado"
                                />
                              ) : null}
                            </Link>
                          </div>
                        ) : null}

                        {/* Bottom action row */}
                        <div className="mt-auto flex items-center gap-2 pt-4">
                          <button
                            type="button"
                            onClick={() => setSelectedGarmentId(garment.id)}
                            className="flex-1 cursor-pointer rounded-full border border-border-warm bg-white px-3 py-2 text-xs font-semibold text-ink transition-colors hover:border-gold hover:bg-linen"
                          >
                            Ver detalle
                          </button>

                          {whatsappUrl ? (
                            <a
                              href={whatsappUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-whatsapp px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-whatsapp-hover"
                            >
                              <MessageCircle
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>WhatsApp</span>
                            </a>
                          ) : null}
                        </div>
                      </div>
                    </article>
                  );
                })}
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
