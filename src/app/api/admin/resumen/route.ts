// Números del panel de inicio del administrador.
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";
import { estadoCuota, inicioDiaAR, inicioMesAR } from "@/lib/membresia";

export const runtime = "nodejs";

export async function GET() {
  const { error } = await exigirRol("ADMIN");
  if (error) return error;

  const hoy = inicioDiaAR();
  const mes = inicioMesAR();

  const [clientes, entrenadores, ingresosHoy, pagosMes, ultimosIngresos, comprobantesPendientes] = await Promise.all([
    prisma.user.findMany({
      where: { role: "USER" },
      select: { id: true, name: true, dni: true, activo: true, pagos: { select: { finMembresia: true } } },
    }),
    prisma.user.count({ where: { role: "TRAINER", activo: true } }),
    // Personas distintas (en modo entrada y salida alguien puede entrar dos veces)
    prisma.asistencia
      .findMany({ where: { fecha: { gte: hoy } }, distinct: ["userId"], select: { userId: true } })
      .then((l) => l.length),
    prisma.pago.aggregate({ where: { fechaPago: { gte: mes } }, _sum: { monto: true }, _count: true }),
    prisma.asistencia.findMany({
      where: { fecha: { gte: hoy } },
      include: { user: { select: { name: true, role: true } } },
      orderBy: { fecha: "desc" },
      take: 8,
    }),
    prisma.comprobante.count({ where: { estado: "PENDIENTE" } }),
  ]);

  const conEstado = clientes.map((c) => {
    const { estado, vence, diasRestantes } = estadoCuota(c.pagos);
    return { id: c.id, name: c.name, dni: c.dni, activo: c.activo, estado, vence, diasRestantes };
  });
  const activos = conEstado.filter((c) => c.activo);

  return NextResponse.json({
    totales: {
      clientes: clientes.length,
      clientesActivos: activos.length,
      alDia: activos.filter((c) => c.estado === "al_dia" || c.estado === "por_vencer").length,
      porVencer: activos.filter((c) => c.estado === "por_vencer").length,
      vencidas: activos.filter((c) => c.estado === "vencida" || c.estado === "sin_pagos").length,
      entrenadores,
      ingresosHoy,
      recaudacionMes: pagosMes._sum.monto ?? 0,
      pagosMes: pagosMes._count,
      comprobantesPendientes,
    },
    porVencer: activos
      .filter((c) => c.estado === "por_vencer")
      .sort((a, b) => (a.diasRestantes ?? 0) - (b.diasRestantes ?? 0))
      .slice(0, 8),
    vencidas: activos
      .filter((c) => c.estado === "vencida")
      .sort((a, b) => (b.diasRestantes ?? 0) - (a.diasRestantes ?? 0))
      .slice(0, 8),
    ultimosIngresos,
  });
}
