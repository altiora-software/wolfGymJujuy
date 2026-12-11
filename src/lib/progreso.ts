// Progreso de entrenamiento: lo que cada cliente marca como hecho y con cuánto peso (solo servidor).
import prisma from "@/lib/prisma";
import { claveEjercicio } from "@/lib/ejercicios";
import { diaSemanaAR, fechaAInput, inicioDiaAR } from "@/lib/membresia";

const MS_DIA = 24 * 60 * 60 * 1000;
const SEMANAS = 12;

/** Lunes a las 00:00 (hora argentina) de la semana de `d`. */
export function inicioSemanaAR(d = new Date()) {
  return new Date(inicioDiaAR(d).getTime() - ((diaSemanaAR(d) + 6) % 7) * MS_DIA);
}

/** Días distintos con al menos un ejercicio hecho, por cliente, desde una fecha. */
export async function diasEntrenados(userIds: string[], desde: Date) {
  const filas = await prisma.registroEjercicio.findMany({
    where: { userId: { in: userIds }, hecho: true, fecha: { gte: desde } },
    select: { userId: true, fecha: true },
    distinct: ["userId", "fecha"],
  });
  const porUsuario = new Map<string, number>();
  for (const f of filas) porUsuario.set(f.userId, (porUsuario.get(f.userId) ?? 0) + 1);
  return porUsuario;
}

/** Último día en que cada cliente marcó algo como hecho. */
export async function ultimosEntrenos(userIds: string[]) {
  const filas = await prisma.registroEjercicio.groupBy({
    by: ["userId"],
    where: { userId: { in: userIds }, hecho: true },
    _max: { fecha: true },
  });
  return new Map(filas.map((f) => [f.userId, f._max.fecha]));
}

/** Todo lo que muestra la pantalla de progreso (del cliente o, para el entrenador, de un alumno). */
export async function resumenProgreso(userId: string, diasPlanificados = 0) {
  const hoy = inicioDiaAR();
  const semanaActual = inicioSemanaAR();
  const desde = new Date(semanaActual.getTime() - (SEMANAS - 1) * 7 * MS_DIA);

  const registros = await prisma.registroEjercicio.findMany({
    where: { userId, fecha: { gte: desde } },
    select: { fecha: true, clave: true, nombre: true, hecho: true, peso: true, reps: true },
    orderBy: { fecha: "asc" },
  });
  const hechos = registros.filter((r) => r.hecho);

  // Días entrenados (sin repetir) y semanas
  const dias = [...new Set(hechos.map((r) => fechaAInput(r.fecha)))];
  const semanas = Array.from({ length: SEMANAS }, (_, i) => {
    const inicio = new Date(desde.getTime() + i * 7 * MS_DIA);
    const fin = inicio.getTime() + 7 * MS_DIA;
    const n = new Set(hechos.filter((r) => r.fecha >= inicio && r.fecha.getTime() < fin).map((r) => fechaAInput(r.fecha))).size;
    return { inicio, dias: n };
  });

  // Racha: semanas seguidas con al menos un entrenamiento (la actual cuenta si ya entrenó)
  let racha = 0;
  for (let i = semanas.length - 1; i >= 0; i--) {
    if (semanas[i].dias > 0) racha++;
    else if (i !== semanas.length - 1) break;
  }

  // Evolución del peso por ejercicio (solo los que tienen peso cargado)
  const porEjercicio = new Map<string, { nombre: string; puntos: { fecha: Date; peso: number; reps: number | null }[] }>();
  for (const r of hechos) {
    if (r.peso == null) continue;
    const e = porEjercicio.get(r.clave) ?? { nombre: r.nombre, puntos: [] };
    e.puntos.push({ fecha: r.fecha, peso: r.peso, reps: r.reps });
    e.nombre = r.nombre;
    porEjercicio.set(r.clave, e);
  }
  const ejercicios = [...porEjercicio.entries()]
    .map(([clave, e]) => {
      const pesos = e.puntos.map((p) => p.peso);
      return {
        clave,
        nombre: e.nombre,
        puntos: e.puntos.slice(-20),
        primero: pesos[0],
        ultimo: pesos[pesos.length - 1],
        maximo: Math.max(...pesos),
        ultimaVez: e.puntos[e.puntos.length - 1].fecha,
      };
    })
    .sort((a, b) => b.ultimaVez.getTime() - a.ultimaVez.getTime());

  const deHoy = registros.filter((r) => r.fecha.getTime() === hoy.getTime());
  const total = await prisma.registroEjercicio.count({ where: { userId, hecho: true } });

  return {
    hoy: deHoy.map((r) => ({ clave: r.clave, hecho: r.hecho, peso: r.peso, reps: r.reps })),
    diasEntrenados: dias,
    semanas,
    racha,
    estaSemana: semanas[semanas.length - 1].dias,
    diasPlanificados,
    ejerciciosHechos: total,
    ejercicios,
  };
}

/** Marca (o desmarca) un ejercicio de hoy y guarda el peso y las repeticiones que usó. */
export async function registrarHoy(
  userId: string,
  datos: { nombre: string; hecho: boolean; peso?: number | null; reps?: number | null }
) {
  const fecha = inicioDiaAR();
  const clave = claveEjercicio(datos.nombre);
  const valores = { nombre: datos.nombre.trim(), hecho: datos.hecho, peso: datos.peso ?? null, reps: datos.reps ?? null };
  if (!datos.hecho && valores.peso == null && valores.reps == null) {
    await prisma.registroEjercicio.deleteMany({ where: { userId, fecha, clave } });
    return null;
  }
  return prisma.registroEjercicio.upsert({
    where: { userId_fecha_clave: { userId, fecha, clave } },
    create: { userId, fecha, clave, ...valores },
    update: valores,
    select: { clave: true, hecho: true, peso: true, reps: true },
  });
}
