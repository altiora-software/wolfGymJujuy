// El cliente elige una rutina del gym y se la carga como su rutina actual.
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";
import { asignarPlantilla } from "@/lib/datos";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(_req: Request, { params }: Ctx) {
  const { sesion, error } = await exigirRol("USER");
  if (error) return error;
  const { id } = await params;

  const publica = await prisma.rutina.findFirst({ where: { id, plantilla: true, publica: true }, select: { id: true } });
  if (!publica) return NextResponse.json({ message: "No encontramos esa rutina." }, { status: 404 });

  await asignarPlantilla(id, [sesion.id], { entrenadorId: null, propia: true });
  return NextResponse.json({ success: true });
}
