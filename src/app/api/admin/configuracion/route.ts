// Ajustes de la pantalla de ingreso (solo administrador).
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";
import { esquemaConfiguracion, obtenerConfiguracion } from "@/lib/configuracion";

export const runtime = "nodejs";

export async function GET() {
  const { error } = await exigirRol("ADMIN");
  if (error) return error;
  return NextResponse.json({ configuracion: await obtenerConfiguracion() });
}

export async function PUT(req: Request) {
  const { error } = await exigirRol("ADMIN");
  if (error) return error;

  const parsed = esquemaConfiguracion.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ message: parsed.error.issues[0].message }, { status: 400 });
  }
  const configuracion = await prisma.configuracion.upsert({
    where: { id: 1 },
    create: { id: 1, ...parsed.data },
    update: parsed.data,
  });
  return NextResponse.json({ configuracion });
}
