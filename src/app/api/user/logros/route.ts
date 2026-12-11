// Racha, nivel y logros del cliente (lo que lo motiva a seguir viniendo).
import { NextResponse } from "next/server";
import { exigirRol } from "@/lib/auth";
import { motivacionCliente } from "@/lib/motivacion";

export const runtime = "nodejs";

export async function GET() {
  const { sesion, error } = await exigirRol("USER");
  if (error) return error;
  return NextResponse.json(await motivacionCliente(sesion.id));
}
