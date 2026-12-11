// Listado de pagos (solo administrador). ?desde=AAAA-MM-DD&hasta=AAAA-MM-DD
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";
import { fechaDesdeInput, inicioMesAR } from "@/lib/membresia";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const { error } = await exigirRol("ADMIN");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const desdeParam = searchParams.get("desde");
  const hastaParam = searchParams.get("hasta");
  const desde = desdeParam ? new Date(`${desdeParam}T00:00:00-03:00`) : inicioMesAR();
  const hasta = hastaParam ? new Date(fechaDesdeInput(hastaParam).getTime() + 12 * 3600 * 1000) : new Date();

  const pagos = await prisma.pago.findMany({
    where: { fechaPago: { gte: desde, lt: hasta } },
    include: { user: { select: { id: true, name: true, dni: true } }, plan: { select: { nombre: true } } },
    orderBy: { fechaPago: "desc" },
  });
  const total = pagos.reduce((acc, p) => acc + (p.monto ?? 0), 0);

  return NextResponse.json({ pagos, total });
}
