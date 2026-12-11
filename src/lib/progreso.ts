// Progreso de entrenamiento: lo que cada cliente marca como hecho y con cuánto peso (solo servidor).
import prisma from "@/lib/prisma";
import { claveEjercicio } from "@/lib/ejercicios";
import { diaSemanaAR, fechaAInput, inicioDiaAR } from "@/lib/membresia";

const MS_DIA = 24 * 60 * 60 * 1000;

/** Lunes a las 00:00 (hora argentina) de la semana de `d`. */
export function inicioSemanaAR(d = new Date()) {
  return new Date(inicioDiaAR(d).getTime() - ((diaSemanaAR(d) + 6) % 7) * MS_DIA);
}

export const ESTADOS = ["pendiente", "en_curso", "pausado", "terminado"] as const;
export type EstadoEjercicio = (typeof ESTADOS)[number];

/** Un día cuenta como entrenado si terminó o empezó al menos un ejercicio. */
const conActividad = { estado: { not: "pendiente" } };

/** Días distintos con actividad, por cliente, desde una fecha. */
export async function diasEntrenados(userIds: string[], desde: Date) {
  const filas = await prisma.registroEjercicio.findMany({
    where: { userId: { in: userIds }, ...conActividad, fecha: { gte: desde } },
    select: { userId: true, fecha: true },
    distinct: ["userId", "fecha"],
  });
  const porUsuario = new Map<string, number>();
  for (const f of filas) porUsuario.set(f.userId, (porUsuario.get(f.userId) ?? 0) + 1);
  return porUsuario;
}

/** Último día con actividad de cada cliente. */
export async function ultimosEntrenos(userIds: string[]) {
  const filas = await prisma.registroEjercicio.groupBy({
    by: ["userId"],
    where: { userId: { in: userIds }, ...conActividad },
    _max: { fecha: true },
  });
  return new Map(filas.map((f) => [f.userId, f._max.fecha]));
}

/** Primer día (00:00 en Argentina) del mes de `d`, corrido `meses` hacia atrás. */
function inicioMesAtras(meses: number, d = new Date()) {
  const [a, m] = fechaAInput(d).split("-").map(Number);
  const fecha = new Date(Date.UTC(a, m - 1 - meses, 1, 12));
  return inicioDiaAR(fecha);
}

/** Todo lo que muestra la pantalla de progreso (del cliente o, para el entrenador, de un alumno). */
export async function resumenProgreso(userId: string, diasPlanificados = 0) {
  const hoy = inicioDiaAR();
  const desde = inicioMesAtras(5);

  const registros = await prisma.registroEjercicio.findMany({
    where: { userId, fecha: { gte: desde } },
    select: { fecha: true, clave: true, nombre: true, estado: true, seriesHechas: true, peso: true, reps: true },
    orderBy: { fecha: "asc" },
  });

  // Por día (AAAA-MM-DD en hora argentina): ejercicios terminados y a medias
  const dias: Record<string, { terminados: number; aMedias: number }> = {};
  for (const r of registros) {
    if (r.estado === "pendiente") continue;
    const iso = fechaAInput(r.fecha);
    const d = (dias[iso] ??= { terminados: 0, aMedias: 0 });
    if (r.estado === "terminado") d.terminados++;
    else d.aMedias++;
  }

  // Racha: semanas seguidas (de lunes a domingo) con al menos un día entrenado; la actual cuenta si ya entrenó
  const semanaActual = inicioSemanaAR();
  const semanasConActividad = new Set(Object.keys(dias).map((iso) => inicioSemanaAR(new Date(`${iso}T12:00:00-03:00`)).getTime()));
  let racha = 0;
  for (let i = 0; ; i++) {
    const t = semanaActual.getTime() - i * 7 * MS_DIA;
    if (t < desde.getTime()) break;
    if (semanasConActividad.has(t)) racha++;
    else if (i > 0) break;
  }
  const estaSemana = Object.keys(dias).filter((iso) => new Date(`${iso}T12:00:00-03:00`) >= semanaActual).length;

  // Evolución del peso por ejercicio (registros con peso, terminados o a medias)
  const porEjercicio = new Map<string, { nombre: string; puntos: { fecha: Date; peso: number; reps: number | null }[] }>();
  for (const r of registros) {
    if (r.peso == null || r.estado === "pendiente") continue;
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
  const total = await prisma.registroEjercicio.count({ where: { userId, estado: "terminado" } });

  return {
    hoy: deHoy.map((r) => ({ clave: r.clave, estado: r.estado as EstadoEjercicio, seriesHechas: r.seriesHechas, peso: r.peso, reps: r.reps })),
    hoyIso: fechaAInput(hoy),
    desde: fechaAInput(desde),
    dias,
    racha,
    estaSemana,
    diasPlanificados,
    ejerciciosHechos: total,
    ejercicios,
  };
}

/** Guarda el estado de un ejercicio de hoy (pendiente, en curso, pausado o terminado), las series hechas y el peso. */
export async function registrarHoy(
  userId: string,
  datos: { nombre: string; estado: EstadoEjercicio; seriesHechas?: number | null; peso?: number | null; reps?: number | null }
) {
  const fecha = inicioDiaAR();
  const clave = claveEjercicio(datos.nombre);
  const valores = {
    nombre: datos.nombre.trim(),
    estado: datos.estado,
    hecho: datos.estado === "terminado",
    seriesHechas: datos.seriesHechas ?? null,
    peso: datos.peso ?? null,
    reps: datos.reps ?? null,
  };
  // Volver a pendiente sin nada anotado = como si no lo hubiera tocado
  if (datos.estado === "pendiente" && !valores.seriesHechas && valores.peso == null && valores.reps == null) {
    await prisma.registroEjercicio.deleteMany({ where: { userId, fecha, clave } });
    return null;
  }
  return prisma.registroEjercicio.upsert({
    where: { userId_fecha_clave: { userId, fecha, clave } },
    create: { userId, fecha, clave, ...valores },
    update: valores,
    select: { clave: true, estado: true, seriesHechas: true, peso: true, reps: true },
  });
}
