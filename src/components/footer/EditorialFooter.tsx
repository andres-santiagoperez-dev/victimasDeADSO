import Link from "next/link";
import { Send } from "lucide-react";
import { TelegramAction } from "@/components/telegram/TelegramAction";

export function EditorialFooter() {
  return (
    <footer className="border-t border-border-warm bg-linen text-ink">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 lg:gap-12">
          <div className="md:col-span-5">
            <Link
              href="/"
              className="inline-flex items-baseline gap-2 text-ink transition-opacity hover:opacity-80"
            >
              <span className="font-display text-2xl font-bold tracking-tight">
                HILVAN
              </span>
              <span className="text-xs font-semibold tracking-[0.22em] text-crimson uppercase">
                Cartago
              </span>
            </Link>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-muted">
              Directorio vivo y catálogo compartido de costureras de Cartago. Sin intermediarios ni comisiones: descubre prendas reales y cierra directo por WhatsApp.
            </p>
            <p className="mt-4 text-xs font-medium text-ink-muted/85">
              Cartago, Valle del Cauca · Capital del Bordado
            </p>
          </div>

          <nav
            aria-label="Enlaces del catálogo"
            className="md:col-span-3"
          >
            <h3 className="text-xs font-bold tracking-[0.14em] text-ink uppercase">
              Vitrina
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  href="/"
                  className="text-ink-muted transition-colors hover:text-crimson"
                >
                  Inicio
                </Link>
              </li>
              <li>
                <Link
                  href="/oficios"
                  className="text-ink-muted transition-colors hover:text-crimson"
                >
                  Los 4 Oficios
                </Link>
              </li>
              <li>
                <Link
                  href="/perchero"
                  className="text-ink-muted transition-colors hover:text-crimson"
                >
                  El Perchero Vivo
                </Link>
              </li>
              <li>
                <Link
                  href="/talleres"
                  className="text-ink-muted transition-colors hover:text-crimson"
                >
                  Talleres Verificados
                </Link>
              </li>
            </ul>
          </nav>

          <div className="md:col-span-4">
            <div className="rounded-2xl border border-border-warm bg-gallery p-6 shadow-xs">
              <h3 className="font-display text-xl font-semibold text-ink">
                ¿Eres costurera en Cartago?
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                Publica tus prendas en segundos enviando una nota de voz y una foto al bot de Telegram. Tu taller queda visible sin formularios largos.
              </p>
              <TelegramAction className="mt-5 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-crimson">
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                Publicar por Telegram
              </TelegramAction>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-border-warm pt-6 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <p>HILVAN · Cartago — Vitrina abierta del oficio textil.</p>
          <p>Trato directo taller a cliente por WhatsApp.</p>
        </div>
      </div>
    </footer>
  );
}
