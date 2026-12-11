// Comprobantes de transferencia que mandaron los clientes (solo administrador). ?estado=PENDIENTE|APROBADO|RECHAZADO
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const { error } = await exigirRol("ADMIN");
  if (error) return error;

  const estado = new URL(req.url).searchParams.get("estado") ?? "PENDIENTE";
  const comprobantes = await prisma.comprobante.findMany({
    where: ["PENDIENTE", "APROBADO", "RECHAZADO"].includes(estado) ? { estado } : {},
    select: {
      id: true,
      planId: true,
      planNombre: true,
      monto: true,
      nota: true,
      estado: true,
      motivo: true,
      createdAt: true,
      revisadoAt: true,
      plan: { select: { duracion: true, unidad: true } },
      user: { select: { id: true, name: true, dni: true, telefono: true, pagos: { select: { finMembresia: true } } } },
    },
    orderBy: { createdAt: estado === "PENDIENTE" ? "asc" : "desc" },
    take: 100,
  });
  return NextResponse.json({ comprobantes });
}
