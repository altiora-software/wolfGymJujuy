// Ver y guardar la rutina de un cliente (entrenadores y administrador).
import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";
import { esquemaRutina, guardarRutina, rutinaActiva } from "@/lib/datos";
import { registrarEvento } from "@/lib/analitica";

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

  const body = await req.json().catch(() => ({}));
  const parsed = esquemaRutina.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: parsed.error.issues[0].message }, { status: 400 });
  }
  const extra = z.array(z.string()).max(500).safeParse(body?.tambienA ?? []);
  if (!extra.success) return NextResponse.json({ message: "Lista de clientes inválida." }, { status: 400 });

  // La misma rutina se puede asignar de una vez a otros clientes
  const otros = await prisma.user.findMany({
    where: { id: { in: extra.data.filter((id) => id !== clienteId) }, role: "USER" },
    select: { id: true, entrenadorId: true },
  });
  const autor = { entrenadorId: sesion.role === "TRAINER" ? sesion.id : null, propia: false };

  const rutina = await guardarRutina(clienteId, parsed.data, autor);
  for (const o of otros) await guardarRutina(o.id, parsed.data, autor);
  registrarEvento({ tipo: "rutina_asignada", sesion, req, datos: { clienteId, clientes: 1 + otros.length } });

  // Si un cliente no tenía entrenador asignado, queda asignado a quien le armó la rutina
  if (sesion.role === "TRAINER") {
    const sinEntrenador = [cliente, ...otros].filter((c) => !c.entrenadorId).map((c) => c.id);
    if (sinEntrenador.length) await prisma.user.updateMany({ where: { id: { in: sinEntrenador } }, data: { entrenadorId: sesion.id } });
  }

  return NextResponse.json({ success: true, rutina, asignadaA: otros.length });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { error } = await exigirRol("TRAINER", "ADMIN");
  if (error) return error;
  const { clienteId } = await params;
  await prisma.rutina.updateMany({ where: { clienteId, activa: true }, data: { activa: false } });
  return NextResponse.json({ success: true });
}
