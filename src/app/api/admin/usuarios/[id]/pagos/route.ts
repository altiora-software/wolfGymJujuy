// Registrar el pago de una cuota (solo administrador).
import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";
import { fechaDesdeInput, sumarMeses } from "@/lib/membresia";
import { registrarEvento } from "@/lib/analitica";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida.");

const esquemaPago = z.object({
  monto: z.coerce.number().nonnegative("El monto no puede ser negativo.").optional(),
  metodo: z.string().trim().max(40).optional(),
  inicioMembresia: fecha,
  finMembresia: fecha.optional(),
  activar: z.boolean().default(true),
  planId: z.string().optional(),
});

export async function POST(req: Request, { params }: Ctx) {
  const { sesion, error } = await exigirRol("ADMIN");
  if (error) return error;
  const { id } = await params;

  const parsed = esquemaPago.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ message: parsed.error.issues[0].message }, { status: 400 });
  }
  const { monto, metodo, activar } = parsed.data;
  const planId = parsed.data.planId ? (await prisma.plan.findUnique({ where: { id: parsed.data.planId }, select: { id: true } }))?.id : undefined;
  const inicio = fechaDesdeInput(parsed.data.inicioMembresia);
  const fin = parsed.data.finMembresia ? fechaDesdeInput(parsed.data.finMembresia) : sumarMeses(inicio, 1);
  if (fin <= inicio) {
    return NextResponse.json({ message: "El fin de la membresía tiene que ser posterior al inicio." }, { status: 400 });
  }

  const pago = await prisma.pago.create({
    data: { userId: id, planId, monto, metodo: metodo || null, fechaPago: new Date(), inicioMembresia: inicio, finMembresia: fin },
  });
  if (activar) await prisma.user.update({ where: { id }, data: { activo: true } });
  registrarEvento({ tipo: "pago_registrado", sesion, req, datos: { clienteId: id, monto: monto ?? null, metodo: metodo || null } });

  return NextResponse.json({ success: true, pago }, { status: 201 });
}
