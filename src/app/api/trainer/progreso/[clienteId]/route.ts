// Progreso de un alumno, para que lo vea su entrenador o el admin.
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";
import { resumenProgreso } from "@/lib/progreso";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ clienteId: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { error } = await exigirRol("TRAINER", "ADMIN");
  if (error) return error;
  const { clienteId } = await params;
  const cliente = await prisma.user.findFirst({ where: { id: clienteId, role: "USER" }, select: { id: true, name: true } });
  if (!cliente) return NextResponse.json({ message: "Cliente no encontrado." }, { status: 404 });
  const dias = await prisma.rutinaDia.count({ where: { rutina: { clienteId, activa: true } } });
  return NextResponse.json({ cliente, ...(await resumenProgreso(clienteId, dias)) });
}
