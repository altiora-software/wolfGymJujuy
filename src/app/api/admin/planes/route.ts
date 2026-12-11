// Planes y precios (solo administrador): listado con números y alta.
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";
import { datosPlan, esquemaPlan } from "@/lib/planes";
import { inicioMesAR } from "@/lib/membresia";

export const runtime = "nodejs";

export async function GET() {
  const { error } = await exigirRol("ADMIN");
  if (error) return error;

  const ahora = new Date();
  const [planes, delMes, vigentes, pendientes] = await Promise.all([
    prisma.plan.findMany({ orderBy: [{ orden: "asc" }, { createdAt: "asc" }] }),
    prisma.pago.groupBy({ by: ["planId"], where: { fechaPago: { gte: inicioMesAR() } }, _sum: { monto: true }, _count: true }),
    // Pagos que siguen vigentes: de cada cliente cuenta el que vence último (su plan actual)
    prisma.pago.findMany({
      where: { finMembresia: { gte: ahora } },
      select: { planId: true, userId: true },
      orderBy: { finMembresia: "desc" },
      distinct: ["userId"],
    }),
    prisma.comprobante.count({ where: { estado: "PENDIENTE" } }),
  ]);

  const numeros = Object.fromEntries(
    planes.map((p) => {
      const mes = delMes.find((d) => d.planId === p.id);
      return [p.id, { cobradoMes: mes?._sum.monto ?? 0, pagosMes: mes?._count ?? 0, clientesVigentes: vigentes.filter((v) => v.planId === p.id).length }];
    })
  );

  return NextResponse.json({ planes: planes.map((p) => ({ ...p, ...numeros[p.id] })), comprobantesPendientes: pendientes });
}

export async function POST(req: Request) {
  const { error } = await exigirRol("ADMIN");
  if (error) return error;

  const parsed = esquemaPlan.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ message: parsed.error.issues[0].message }, { status: 400 });

  const ultimo = await prisma.plan.aggregate({ _max: { orden: true } });
  const plan = await prisma.plan.create({ data: { ...datosPlan(parsed.data), orden: (ultimo._max.orden ?? -1) + 1 } });
  return NextResponse.json({ plan }, { status: 201 });
}
