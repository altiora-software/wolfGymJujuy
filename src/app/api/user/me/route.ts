// Datos del panel del cliente (o del entrenador, para su perfil).
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";
import { rutinaActiva } from "@/lib/datos";
import { diaSemanaAR, estadoCuota } from "@/lib/membresia";

export const runtime = "nodejs";

export async function GET() {
  const { sesion, error } = await exigirRol("USER", "TRAINER", "ADMIN");
  if (error) return error;

  const user = await prisma.user.findUnique({
    where: { id: sesion.id },
    select: {
      id: true,
      name: true,
      dni: true,
      email: true,
      telefono: true,
      role: true,
      entrenador: { select: { name: true } },
      pagos: {
        select: { id: true, fechaPago: true, inicioMembresia: true, finMembresia: true, monto: true },
        orderBy: { finMembresia: "desc" },
      },
      asistencias: { select: { fecha: true }, orderBy: { fecha: "desc" }, take: 30 },
    },
  });
  if (!user) return NextResponse.json({ message: "Usuario no encontrado." }, { status: 404 });

  return NextResponse.json({
    user,
    cuota: estadoCuota(user.pagos),
    rutina: await rutinaActiva(user.id),
    hoy: diaSemanaAR(),
  });
}
