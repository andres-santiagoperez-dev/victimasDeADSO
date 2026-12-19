import type { Metadata } from "next";
import { TalleresDirectoryClient } from "@/components/workshops/TalleresDirectoryClient";
import { getAllGarments } from "@/lib/catalog-store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Talleres y Costureras Verificadas — HILVAN · Cartago",
  description:
    "Conoce los talleres y costureras verificadas de Cartago, Valle del Cauca. Filtra por oficio, explora sus prendas reales y escribe directo por WhatsApp.",
};

export default async function TalleresPage() {
  const garments = await getAllGarments();
  return <TalleresDirectoryClient garments={garments} />;
}
