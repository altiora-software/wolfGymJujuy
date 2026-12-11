// Reporte de uso de la app para el administrador (/dashboard/admin/uso).
// "Usó la app" = abrió alguna pantalla de su panel, marcó un ejercicio o mandó un comprobante.
// Los ejercicios y comprobantes ya existían antes de la analítica, así que el reporte
// muestra uso también hacia atrás. El kiosco de la entrada se cuenta aparte.
import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";

export const runtime = "nodejs";

const TZ = "America/Argentina/Buenos_Aires";
const dia = (col: string) => Prisma.raw(`to_char((${col} AT TIME ZONE 'UTC') AT TIME ZONE '${TZ}', 'YYYY-MM-DD')`);

/** Actividad de clientes en la app desde una fecha: (uid, t) */
const actividad = (desde: Date) => Prisma.sql`
  SELECT "userId" AS uid, "createdAt" AS t FROM "Evento"
    WHERE rol = 'USER' AND "userId" IS NOT NULL AND tipo NOT LIKE 'kiosco%'
      AND tipo NOT IN ('ejercicio_marcado', 'comprobante_enviado') AND "createdAt" >= ${desde}
  UNION ALL
  SELECT "userId", "updatedAt" FROM "RegistroEjercicio" WHERE "updatedAt" >= ${desde}
  UNION ALL
  SELECT "userId", "createdAt" FROM "Comprobante" WHERE "createdAt" >= ${desde}
`;

const n = (v: unknown) => Number(v ?? 0);

export async function GET(req: Request) {
  const { error } = await exigirRol("ADMIN");
  if (error) return error;

  const dias = Math.min(365, Math.max(7, Number(new URL(req.url).searchParams.get("dias")) || 30));
  const ahora = new Date();
  const desde = new Date(ahora.getTime() - dias * 86400000);
  const hace = (d: number) => new Date(ahora.getTime() - d * 86400000);
  const siempre = new Date(0);

  const [
    clientesActivos,
    [usoGeneral],
    [usoPeriodo],
    porDia,
    kioscoPorDia,
    webPorDia,
    porDispositivo,
    porHora,
    secciones,
    acciones,
    topClientes,
    [instalada],
  ] = await Promise.all([
    prisma.user.count({ where: { role: "USER", activo: true } }),
    prisma.$queryRaw<{ alguna_vez: number; hoy: number; semana: number; mes: number }[]>`
      WITH a AS (${actividad(siempre)})
      SELECT count(DISTINCT uid)::int AS alguna_vez,
             count(DISTINCT uid) FILTER (WHERE ${dia("t")} = ${dia("(now() AT TIME ZONE 'UTC')")})::int AS hoy,
             count(DISTINCT uid) FILTER (WHERE t >= ${hace(7)})::int AS semana,
             count(DISTINCT uid) FILTER (WHERE t >= ${hace(30)})::int AS mes
      FROM a`,
    prisma.$queryRaw<{ clientes: number; vistas: number; ejercicios: number; comprobantes: number; ingresos: number; visitantes_web: number }[]>`
      SELECT
        (SELECT count(DISTINCT uid)::int FROM (${actividad(desde)}) a) AS clientes,
        (SELECT count(*)::int FROM "Evento" WHERE tipo = 'vista' AND rol = 'USER' AND "createdAt" >= ${desde}) AS vistas,
        (SELECT count(*)::int FROM "RegistroEjercicio" WHERE hecho AND "updatedAt" >= ${desde}) AS ejercicios,
        (SELECT count(*)::int FROM "Comprobante" WHERE "createdAt" >= ${desde}) AS comprobantes,
        (SELECT count(*)::int FROM "Asistencia" a JOIN "User" u ON u.id = a."userId" WHERE u.role = 'USER' AND a.fecha >= ${desde}) AS ingresos,
        (SELECT count(DISTINCT visitante)::int FROM "Evento" WHERE tipo = 'vista' AND "userId" IS NULL AND ruta NOT LIKE '/dashboard%' AND "createdAt" >= ${desde}) AS visitantes_web`,
    prisma.$queryRaw<{ dia: string; clientes: number; acciones: number }[]>`
      SELECT ${dia("t")} AS dia, count(DISTINCT uid)::int AS clientes, count(*)::int AS acciones
      FROM (${actividad(desde)}) a GROUP BY 1`,
    prisma.$queryRaw<{ dia: string; ingresos: number }[]>`
      SELECT ${dia("a.fecha")} AS dia, count(*)::int AS ingresos
      FROM "Asistencia" a JOIN "User" u ON u.id = a."userId"
      WHERE u.role = 'USER' AND a.fecha >= ${desde} GROUP BY 1`,
    prisma.$queryRaw<{ dia: string; visitantes: number }[]>`
      SELECT ${dia('"createdAt"')} AS dia, count(DISTINCT visitante)::int AS visitantes
      FROM "Evento" WHERE tipo = 'vista' AND "userId" IS NULL AND ruta NOT LIKE '/dashboard%' AND "createdAt" >= ${desde} GROUP BY 1`,
    prisma.$queryRaw<{ dispositivo: string; clientes: number; vistas: number }[]>`
      SELECT coalesce(dispositivo, 'desconocido') AS dispositivo, count(DISTINCT "userId")::int AS clientes, count(*)::int AS vistas
      FROM "Evento" WHERE tipo = 'vista' AND rol = 'USER' AND "createdAt" >= ${desde}
      GROUP BY 1 ORDER BY 3 DESC`,
    prisma.$queryRaw<{ hora: number; acciones: number }[]>`
      SELECT extract(hour FROM (t AT TIME ZONE 'UTC') AT TIME ZONE ${TZ})::int AS hora, count(*)::int AS acciones
      FROM (${actividad(desde)}) a GROUP BY 1 ORDER BY 1`,
    prisma.$queryRaw<{ ruta: string; vistas: number; clientes: number }[]>`
      SELECT ruta, count(*)::int AS vistas, count(DISTINCT "userId")::int AS clientes
      FROM "Evento" WHERE tipo = 'vista' AND rol = 'USER' AND "createdAt" >= ${desde}
      GROUP BY 1 ORDER BY 2 DESC LIMIT 10`,
    prisma.$queryRaw<{ tipo: string; cantidad: number }[]>`
      SELECT tipo, count(*)::int AS cantidad FROM "Evento"
      WHERE tipo <> 'vista' AND "createdAt" >= ${desde} GROUP BY 1 ORDER BY 2 DESC`,
    prisma.$queryRaw<{ id: string; nombre: string; dias_activos: number; acciones: number; ultimo_uso: Date; ingresos: number }[]>`
      SELECT u.id, u.name AS nombre, count(DISTINCT ${dia("a.t")})::int AS dias_activos, count(*)::int AS acciones, max(a.t) AS ultimo_uso,
             (SELECT count(*)::int FROM "Asistencia" s WHERE s."userId" = u.id AND s.fecha >= ${desde}) AS ingresos
      FROM (${actividad(desde)}) a JOIN "User" u ON u.id = a.uid
      GROUP BY u.id, u.name ORDER BY 3 DESC, 4 DESC LIMIT 15`,
    prisma.$queryRaw<{ con_datos: number; instalada: number }[]>`
      SELECT count(DISTINCT "userId") FILTER (WHERE instalada IS NOT NULL)::int AS con_datos,
             count(DISTINCT "userId") FILTER (WHERE instalada)::int AS instalada
      FROM "Evento" WHERE tipo = 'vista' AND rol = 'USER' AND "createdAt" >= ${desde}`,
  ]);

  // Serie diaria completa (con ceros en los días sin uso), en hora argentina
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
  const mapa = <T extends { dia: string }>(filas: T[]) => new Map(filas.map((f) => [f.dia, f]));
  const [mDia, mKiosco, mWeb] = [mapa(porDia), mapa(kioscoPorDia), mapa(webPorDia)];
  const serie = Array.from({ length: dias }, (_, i) => {
    const d = fmt.format(hace(dias - 1 - i));
    return {
      dia: d,
      clientes: n(mDia.get(d)?.clientes),
      acciones: n(mDia.get(d)?.acciones),
      ingresos: n(mKiosco.get(d)?.ingresos),
      visitantesWeb: n(mWeb.get(d)?.visitantes),
    };
  });

  return NextResponse.json({
    dias,
    desde,
    clientesActivos,
    uso: {
      algunaVez: n(usoGeneral?.alguna_vez),
      hoy: n(usoGeneral?.hoy),
      semana: n(usoGeneral?.semana),
      mes: n(usoGeneral?.mes),
    },
    periodo: {
      clientes: n(usoPeriodo?.clientes),
      vistas: n(usoPeriodo?.vistas),
      ejercicios: n(usoPeriodo?.ejercicios),
      comprobantes: n(usoPeriodo?.comprobantes),
      ingresos: n(usoPeriodo?.ingresos),
      visitantesWeb: n(usoPeriodo?.visitantes_web),
    },
    serie,
    porDispositivo,
    porHora: Array.from({ length: 24 }, (_, h) => ({ hora: h, acciones: n(porHora.find((p) => p.hora === h)?.acciones) })),
    secciones,
    acciones,
    topClientes,
    instalada: { conDatos: n(instalada?.con_datos), instalada: n(instalada?.instalada) },
  });
}
