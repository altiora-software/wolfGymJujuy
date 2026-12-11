// Clientes para el entrenador: con estado de cuota, rutina y si vinieron hoy.
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";
import { estadoCuota, inicioDiaAR } from "@/lib/membresia";
import { diasEntrenados, inicioSemanaAR, ultimosEntrenos } from "@/lib/progreso";

export const runtime = "nodejs";

export async function GET() {
  const { sesion, error } = await exigirRol("TRAINER", "ADMIN");
  if (error) return error;

  const hoy = inicioDiaAR();
  const clientes = await prisma.user.findMany({
    where: { role: "USER", activo: true },
    select: {
      id: true,
      name: true,
      dni: true,
      telefono: true,
      entrenadorId: true,
      entrenador: { select: { name: true } },
      pagos: { select: { finMembresia: true } },
      asistencias: { where: { fecha: { gte: hoy } }, select: { fecha: true }, take: 1 },
      rutinas: {
        where: { activa: true },
        select: { id: true, nombre: true, propia: true, updatedAt: true, origen: { select: { nombre: true } }, _count: { select: { dias: true } } },
        orderBy: { updatedAt: "desc" },
        take: 1,
      },
    },
    orderBy: { name: "asc" },
  });

  const ids = clientes.map((c) => c.id);
  const [semana, ultimos] = await Promise.all([diasEntrenados(ids, inicioSemanaAR()), ultimosEntrenos(ids)]);

  return NextResponse.json({
    yo: sesion,
    clientes: clientes.map((c) => ({
      id: c.id,
      name: c.name,
      dni: c.dni,
      telefono: c.telefono,
      esMio: c.entrenadorId === sesion.id,
      entrenador: c.entrenador?.name ?? null,
      cuota: estadoCuota(c.pagos),
      vinoHoy: c.asistencias[0]?.fecha ?? null,
      rutina: c.rutinas[0] ?? null,
      // Progreso: días entrenados esta semana y último día que marcó ejercicios
      estaSemana: semana.get(c.id) ?? 0,
      ultimoEntreno: ultimos.get(c.id) ?? null,
    })),
  });
}
