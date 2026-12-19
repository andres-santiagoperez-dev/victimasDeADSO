"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { Send, X } from "lucide-react";
import { HAS_TELEGRAM_BOT, TELEGRAM_BOT_URL } from "@/lib/whatsapp";

interface TelegramActionProps {
  className: string;
  children: ReactNode;
  onBeforeOpen?: () => void;
}

export function TelegramAction({
  className,
  children,
  onBeforeOpen,
}: TelegramActionProps) {
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (!modalOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setModalOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalOpen]);

  if (HAS_TELEGRAM_BOT) {
    return (
      <a
        href={TELEGRAM_BOT_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onBeforeOpen}
        className={className}
      >
        {children}
      </a>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          onBeforeOpen?.();
          setModalOpen(true);
        }}
        className={`cursor-pointer ${className}`}
      >
        {children}
      </button>

      {modalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="telegram-preview-title"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#1A1614]/55 p-4 backdrop-blur-xs"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="relative w-full max-w-md rounded-3xl border border-border-warm bg-gallery p-6 text-left text-ink shadow-2xl sm:p-7"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              aria-label="Cerrar aviso"
              className="absolute top-4 right-4 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-border-warm bg-linen text-ink-muted transition-colors hover:border-crimson/40 hover:text-crimson"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-linen px-3 py-1 text-[11px] font-semibold tracking-wider text-crimson uppercase">
              <Send className="h-3 w-3 text-gold" aria-hidden="true" />
              Modo vista previa Front-End
            </div>

            <h3
              id="telegram-preview-title"
              className="mt-4 font-display text-2xl font-semibold text-ink"
            >
              Bot de Telegram en integración
            </h3>

            <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
              Esta vitrina corre de forma independiente sin necesidad de
              conectar el bot todavía. Cuando el bot de Telegram esté listo,
              cada costurera enviará su nota de voz y foto y la prenda aparecerá
              automáticamente en <strong>El Perchero Vivo</strong>.
            </p>

            <div className="mt-5 rounded-2xl border border-border-warm bg-linen px-4 py-3 text-xs text-ink-muted">
              Para activar el enlace directo más adelante, basta con definir{" "}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-crimson">
                NEXT_PUBLIC_TELEGRAM_BOT_URL
              </code>{" "}
              en <code className="font-mono text-[11px]">.env.local</code>.
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-2.5">
              <Link
                href="/perchero"
                onClick={() => setModalOpen(false)}
                className="inline-flex items-center justify-center rounded-full border border-border-warm bg-white px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-gold"
              >
                Ver El Perchero
              </Link>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="inline-flex cursor-pointer items-center justify-center rounded-full bg-crimson px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-crimson-dark"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
