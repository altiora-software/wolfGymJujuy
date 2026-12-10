// Ingresos registrados en un día (solo administrador). ?fecha=AAAA-MM-DD
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";
import { inicioDiaAR } from "@/lib/membresia";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const { error } = await exigirRol("ADMIN");
  if (error) return error;

  const fecha = new URL(req.url).searchParams.get("fecha");
  const desde = fecha ? new Date(`${fecha}T00:00:00-03:00`) : inicioDiaAR();
  const hasta = new Date(desde.getTime() + 24 * 3600 * 1000);

  const asistencias = await prisma.asistencia.findMany({
    where: { fecha: { gte: desde, lt: hasta } },
    include: { user: { select: { id: true, name: true, dni: true, role: true } } },
    orderBy: { fecha: "desc" },
  });
  return NextResponse.json({ asistencias });
}
