// Junta de la base lo que hace falta para la racha, el nivel y los logros del cliente (solo servidor).
import prisma from "@/lib/prisma";
import { calcularMotivacion, contarRecords } from "@/lib/logros";
import { fechaAInput } from "@/lib/membresia";

const MS_DIA = 24 * 60 * 60 * 1000;
/** Hora del día en Argentina (UTC-3, sin horario de verano). */
const horaAR = (d: Date) => (d.getUTCHours() + 21) % 24;

export async function motivacionCliente(userId: string) {
  const [user, asistencias, actividad, ejerciciosTerminados, conPeso, diasRutina] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { createdAt: true, pagos: { select: { inicioMembresia: true }, orderBy: { inicioMembresia: "asc" }, take: 1 } },
    }),
    prisma.asistencia.findMany({ where: { userId }, select: { fecha: true } }),
    prisma.registroEjercicio.findMany({
      where: { userId, estado: { not: "pendiente" } },
      select: { fecha: true },
      distinct: ["fecha"],
    }),
    prisma.registroEjercicio.count({ where: { userId, estado: "terminado" } }),
    prisma.registroEjercicio.findMany({
      where: { userId, peso: { not: null }, estado: { not: "pendiente" } },
      select: { clave: true, peso: true },
      orderBy: { fecha: "asc" },
    }),
    prisma.rutinaDia.count({ where: { rutina: { clienteId: userId, activa: true } } }),
  ]);

  const alta = user?.pagos[0]?.inicioMembresia ?? user?.createdAt ?? new Date();

  return calcularMotivacion({
    hoyIso: fechaAInput(new Date()),
    diasEntrenados: [...asistencias.map((a) => fechaAInput(a.fecha)), ...actividad.map((r) => fechaAInput(r.fecha))],
    ejerciciosTerminados,
    records: contarRecords(conPeso.map((r) => ({ clave: r.clave, peso: r.peso as number }))),
    madrugadas: asistencias.filter((a) => horaAR(a.fecha) < 8).length,
    noches: asistencias.filter((a) => horaAR(a.fecha) >= 21).length,
    mesesSocio: Math.max(0, Math.floor((Date.now() - alta.getTime()) / (30.44 * MS_DIA))),
    metaSemanal: diasRutina || 3,
  });
}
