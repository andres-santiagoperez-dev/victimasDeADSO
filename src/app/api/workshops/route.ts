import { NextResponse } from "next/server";
import { SEED_WORKSHOPS } from "@/data/catalog";

export function GET() {
  return NextResponse.json({
    workshops: SEED_WORKSHOPS,
    count: SEED_WORKSHOPS.length,
  });
}
