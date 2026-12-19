import type { Metadata } from "next";
import {
  Barlow_Condensed,
  Cormorant_Garamond,
  Plus_Jakarta_Sans,
} from "next/font/google";
import { SiteShell } from "@/components/layout/SiteShell";
import { getAllGarments } from "@/lib/catalog-store";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

const cormorantGaramond = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-condensed",
  display: "swap",
});

export const metadata: Metadata = {
  title: "HILVAN · Cartago — Vitrina Viva de Costureras y Talleres Verificados",
  description:
    "Vitrina editorial y directorio vivo de costureras, bordadoras y talleres verificados de Cartago, Valle del Cauca. Conecta directo por WhatsApp con el taller.",
  keywords: [
    "Hilván Cartago",
    "bordado de Cartago",
    "deshilado artesanal",
    "costureras en Cartago",
    "modistería a medida",
    "confección Valle del Cauca",
  ],
  openGraph: {
    title: "HILVAN · Cartago — Vitrina Viva de Costureras y Talleres Verificados",
    description:
      "Prendas bordadas, modistería a medida y confección local publicada directamente desde los talleres de Cartago.",
    locale: "es_CO",
    type: "website",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const initialGarments = await getAllGarments();

  return (
    <html
      lang="es"
      className={`${plusJakartaSans.variable} ${cormorantGaramond.variable} ${barlowCondensed.variable}`}
    >
      <body className="min-h-screen bg-gallery font-sans text-ink antialiased selection:bg-crimson/15 selection:text-crimson-dark">
        <SiteShell initialGarments={initialGarments}>{children}</SiteShell>
      </body>
    </html>
  );
}
