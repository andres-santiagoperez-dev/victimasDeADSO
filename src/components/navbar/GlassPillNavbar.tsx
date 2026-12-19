"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Heart, Menu, X } from "lucide-react";
import { useFavorites } from "@/components/favorites/FavoritesContext";
import { TelegramAction } from "@/components/telegram/TelegramAction";
import {
  EDITORIAL_EASE,
  HEART_SPRING,
  resolveTransition,
} from "@/lib/motion";
import { useHydratedReducedMotion } from "@/lib/useHydratedReducedMotion";

interface NavLinkItem {
  label: string;
  href: "/" | "/oficios" | "/perchero" | "/talleres";
}

const NAV_LINKS: NavLinkItem[] = [
  { label: "Inicio", href: "/" },
  { label: "Oficios", href: "/oficios" },
  { label: "El Perchero", href: "/perchero" },
  { label: "Talleres", href: "/talleres" },
];

function isRouteActive(pathname: string, href: NavLinkItem["href"]): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function GlassPillNavbar() {
  const pathname = usePathname() || "/";
  const prefersReducedMotion = useHydratedReducedMotion();
  const { favoriteIds, openDrawer } = useFavorites();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const favoritesCount = favoriteIds.length;

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-4 z-50 flex flex-col items-center px-3 sm:top-5 sm:px-6">
      <nav
        aria-label="Navegación principal"
        className="pointer-events-auto flex w-full max-w-5xl items-center justify-between gap-2 rounded-full border border-gold/25 bg-[#2C1814]/80 px-4 py-2 text-white shadow-lg backdrop-blur-md sm:px-5 sm:py-2.5"
      >
        <Link
          href="/"
          onClick={() => setMobileMenuOpen(false)}
          className="group flex shrink-0 flex-col leading-none focus-visible:rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
        >
          <span className="font-display text-lg font-semibold tracking-[0.22em] text-white transition-colors group-hover:text-linen sm:text-xl">
            HILVAN
          </span>
          <span className="mt-0.5 text-[9px] font-medium tracking-[0.35em] text-gold">
            CARTAGO
          </span>
        </Link>

        <ul className="hidden items-center gap-1 md:flex lg:gap-2">
          {NAV_LINKS.map((item) => {
            const isActive = isRouteActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`rounded-full px-3 py-1.5 text-sm whitespace-nowrap font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold lg:px-3.5 ${
                    isActive
                      ? "bg-white/15 text-white"
                      : "text-white/80 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            data-testid="navbar-favorites-btn"
            onClick={openDrawer}
            aria-label="Ver prendas guardadas"
            className="relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition-colors hover:border-gold/50 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          >
            <Heart
              className={`h-4 w-4 transition-colors ${
                favoritesCount > 0 ? "fill-crimson text-crimson" : "text-white"
              }`}
              aria-hidden="true"
            />
            {favoritesCount > 0 ? (
              <motion.span
                key={favoritesCount}
                data-testid="navbar-favorites-count"
                initial={
                  prefersReducedMotion
                    ? false
                    : { scale: 0.65, opacity: 0.7 }
                }
                animate={{ scale: 1, opacity: 1 }}
                transition={resolveTransition(
                  prefersReducedMotion,
                  HEART_SPRING,
                )}
                className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold leading-none text-ink"
              >
                {favoritesCount}
              </motion.span>
            ) : null}
          </button>

          <TelegramAction className="group inline-flex items-center gap-2 rounded-full bg-crimson py-1.5 pr-1.5 pl-3.5 text-xs font-semibold text-white transition-colors hover:bg-crimson-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold sm:pl-4 sm:text-sm">
            <span className="hidden sm:inline">Publicar en Telegram</span>
            <span className="sm:hidden">Publicar</span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-crimson transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </TelegramAction>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="hilvan-mobile-menu"
            aria-label={
              mobileMenuOpen
                ? "Cerrar menú de navegación"
                : "Abrir menú de navegación"
            }
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {mobileMenuOpen ? (
          <motion.div
            id="hilvan-mobile-menu"
            initial={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 0, y: -10, scale: 0.98 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -8, scale: 0.98 }
            }
            transition={resolveTransition(prefersReducedMotion, {
              duration: 0.2,
              ease: EDITORIAL_EASE,
            })}
            className="pointer-events-auto mt-2 w-full max-w-5xl rounded-3xl border border-gold/25 bg-[#2C1814]/95 p-4 text-white shadow-xl backdrop-blur-md md:hidden"
          >
            <ul className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => {
                const isActive = isRouteActive(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      aria-current={isActive ? "page" : undefined}
                      className={`flex items-center justify-between rounded-2xl px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${
                        isActive
                          ? "bg-white/15 text-white"
                          : "text-white/85 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <span>{item.label}</span>
                      {isActive ? (
                        <span
                          className="h-1.5 w-1.5 rounded-full bg-gold"
                          aria-hidden="true"
                        />
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="mt-3 border-t border-white/10 pt-3">
              <TelegramAction
                onBeforeOpen={() => setMobileMenuOpen(false)}
                className="flex w-full items-center justify-between rounded-full bg-crimson px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-crimson-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
              >
                <span>Publicar prenda en Telegram</span>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-crimson">
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </TelegramAction>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
