// Aprobar o rechazar un comprobante (solo administrador).
// Aprobar registra el pago (medio: Transferencia), renueva la cuota y habilita al cliente.
import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";
import { fechaDesdeInput } from "@/lib/membresia";
import { registrarEvento } from "@/lib/analitica";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida.");

const esquema = z.discriminatedUnion("accion", [
  z.object({
    accion: z.literal("aprobar"),
    inicioMembresia: fecha,
    finMembresia: fecha,
    monto: z.coerce.number().nonnegative("El monto no puede ser negativo."),
  }),
  z.object({ accion: z.literal("rechazar"), motivo: z.string().trim().max(200).optional() }),
]);

export async function PUT(req: Request, { params }: Ctx) {
  const { sesion, error } = await exigirRol("ADMIN");
  if (error) return error;
  const { id } = await params;

  const parsed = esquema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ message: parsed.error.issues[0].message }, { status: 400 });
  const datos = parsed.data;

  const c = await prisma.comprobante.findUnique({ where: { id }, select: { id: true, estado: true, userId: true, planId: true } });
  if (!c) return NextResponse.json({ message: "El comprobante no existe." }, { status: 404 });
  if (c.estado !== "PENDIENTE") return NextResponse.json({ message: "Este comprobante ya fue revisado." }, { status: 409 });

  if (datos.accion === "rechazar") {
    await prisma.comprobante.update({ where: { id }, data: { estado: "RECHAZADO", motivo: datos.motivo || null, revisadoAt: new Date() } });
    registrarEvento({ tipo: "comprobante_revisado", sesion, req, datos: { resultado: "RECHAZADO", clienteId: c.userId } });
    return NextResponse.json({ success: true });
  }

  const inicio = fechaDesdeInput(datos.inicioMembresia);
  const fin = fechaDesdeInput(datos.finMembresia);
  if (fin <= inicio) return NextResponse.json({ message: "El fin de la membresía tiene que ser posterior al inicio." }, { status: 400 });

  try {
    await prisma.$transaction(async (tx) => {
    // Se marca primero, condicionado a que siga pendiente, para no cobrar dos veces si se aprieta dos veces
    const marcado = await tx.comprobante.updateMany({ where: { id, estado: "PENDIENTE" }, data: { estado: "APROBADO", revisadoAt: new Date() } });
    if (marcado.count === 0) throw new Error("ya revisado");
    const pago = await tx.pago.create({
      data: { userId: c.userId, planId: c.planId, monto: datos.monto, metodo: "Transferencia", fechaPago: new Date(), inicioMembresia: inicio, finMembresia: fin },
    });
    await tx.comprobante.update({ where: { id }, data: { pagoId: pago.id } });
    await tx.user.update({ where: { id: c.userId }, data: { activo: true } });
    });
  } catch {
    return NextResponse.json({ message: "Este comprobante ya fue revisado." }, { status: 409 });
  }
  registrarEvento({ tipo: "comprobante_revisado", sesion, req, datos: { resultado: "APROBADO", clienteId: c.userId, monto: datos.monto } });
  registrarEvento({ tipo: "pago_registrado", sesion, req, datos: { clienteId: c.userId, monto: datos.monto, metodo: "Transferencia" } });
  return NextResponse.json({ success: true });
}
