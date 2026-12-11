// Ver y guardar la rutina de un cliente (entrenadores y administrador).
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";
import { esquemaRutina, guardarRutina, rutinaActiva } from "@/lib/datos";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ clienteId: string }> };

async function cargarCliente(clienteId: string) {
  return prisma.user.findFirst({
    where: { id: clienteId, role: "USER" },
    select: { id: true, name: true, dni: true, entrenadorId: true },
  });
}

export async function GET(_req: Request, { params }: Ctx) {
  const { error } = await exigirRol("TRAINER", "ADMIN");
  if (error) return error;
  const { clienteId } = await params;

  const cliente = await cargarCliente(clienteId);
  if (!cliente) return NextResponse.json({ message: "Cliente no encontrado." }, { status: 404 });

  return NextResponse.json({ cliente, rutina: await rutinaActiva(clienteId) });
}

export async function PUT(req: Request, { params }: Ctx) {
  const { sesion, error } = await exigirRol("TRAINER", "ADMIN");
  if (error) return error;
  const { clienteId } = await params;

  const cliente = await cargarCliente(clienteId);
  if (!cliente) return NextResponse.json({ message: "Cliente no encontrado." }, { status: 404 });

  const parsed = esquemaRutina.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ message: parsed.error.issues[0].message }, { status: 400 });
  }
  const rutina = await guardarRutina(clienteId, parsed.data, {
    entrenadorId: sesion.role === "TRAINER" ? sesion.id : null,
    propia: false,
  });
  // Si el cliente no tenía entrenador asignado, queda asignado a quien le armó la rutina
  if (sesion.role === "TRAINER" && !cliente.entrenadorId) {
    await prisma.user.update({ where: { id: clienteId }, data: { entrenadorId: sesion.id } });
  }

  return NextResponse.json({ success: true, rutina });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { error } = await exigirRol("TRAINER", "ADMIN");
  if (error) return error;
  const { clienteId } = await params;
  await prisma.rutina.updateMany({ where: { clienteId, activa: true }, data: { activa: false } });
  return NextResponse.json({ success: true });
}
