// Datos para pagar por transferencia: alias, CBU, titular... (solo administrador).
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";
import { esquemaDatosPago, obtenerDatosPago } from "@/lib/planes";

export const runtime = "nodejs";

export async function GET() {
  const { error } = await exigirRol("ADMIN");
  if (error) return error;
  return NextResponse.json({ datosPago: await obtenerDatosPago() });
}

export async function PUT(req: Request) {
  const { error } = await exigirRol("ADMIN");
  if (error) return error;

  const parsed = esquemaDatosPago.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ message: parsed.error.issues[0].message }, { status: 400 });

  await prisma.configuracion.upsert({ where: { id: 1 }, create: { id: 1, ...parsed.data }, update: parsed.data });
  return NextResponse.json({ datosPago: await obtenerDatosPago() });
}
