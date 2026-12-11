// Planes visibles y datos para transferir (público: lo usa la web y el panel del cliente).
import { NextResponse } from "next/server";
import { obtenerDatosPago, planesActivos } from "@/lib/planes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const [planes, datosPago] = await Promise.all([planesActivos(), obtenerDatosPago()]);
  return NextResponse.json({ planes, datosPago });
}
