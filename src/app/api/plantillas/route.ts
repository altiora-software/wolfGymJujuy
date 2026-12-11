// Plantillas de rutina: rutinas del gym que no son de ningún cliente.
// Entrenadores y admin las ven todas; los clientes, solo las públicas (para cargárselas).
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET() {
  const { sesion, error } = await exigirRol("ADMIN", "TRAINER", "USER");
  if (error) return error;

  const plantillas = await prisma.rutina.findMany({
    where: { plantilla: true, ...(sesion.role === "USER" ? { publica: true } : {}) },
    select: {
      id: true,
      nombre: true,
      objetivo: true,
      nivel: true,
      publica: true,
      updatedAt: true,
      entrenador: { select: { name: true } },
      dias: {
        orderBy: { diaSemana: "asc" },
        select: {
          diaSemana: true,
          titulo: true,
          ejercicios: { orderBy: { orden: "asc" }, select: { nombre: true, base: { select: { grupo: true } } } },
        },
      },
      // Cuántos clientes la tienen hoy como rutina activa
      _count: { select: { copias: { where: { activa: true, clienteId: { not: null } } } } },
    },
    orderBy: { updatedAt: "desc" },
  });

  // Para el cliente: de qué plantilla salió su rutina actual
  const mia =
    sesion.role === "USER"
      ? await prisma.rutina.findFirst({ where: { clienteId: sesion.id, activa: true }, select: { origenId: true }, orderBy: { updatedAt: "desc" } })
      : null;

  return NextResponse.json({
    yo: sesion,
    actual: mia?.origenId ?? null,
    plantillas: plantillas.map(({ dias, _count, ...p }) => ({
      ...p,
      enUso: _count.copias,
      dias: dias.map((d) => ({ diaSemana: d.diaSemana, titulo: d.titulo, ejercicios: d.ejercicios.length })),
      grupos: [...new Set(dias.flatMap((d) => d.ejercicios.map((e) => e.base?.grupo).filter((g): g is string => Boolean(g))))],
      ejercicios: dias.reduce((n, d) => n + d.ejercicios.length, 0),
    })),
  });
}
