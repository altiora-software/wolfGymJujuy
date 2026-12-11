// src/lib/datos.ts
// Consultas y validaciones compartidas entre rutas de la API (solo servidor).
import { z } from "zod";
import prisma from "@/lib/prisma";
import { diaSemanaAR } from "@/lib/membresia";
import { CATALOGO_INICIAL, claveEjercicio, fotosIniciales } from "@/lib/ejercicios";

export function normalizarDni(valor: unknown) {
  return String(valor ?? "").replace(/\D/g, "");
}

export const esquemaDni = z
  .string()
  .transform(normalizarDni)
  .refine((v) => v.length >= 7 && v.length <= 9, "El DNI debe tener entre 7 y 9 números.");

/** Incluye todo lo necesario para mostrar una rutina completa (con la multimedia de cada ejercicio). */
export const includeRutina = {
  dias: {
    orderBy: { diaSemana: "asc" as const },
    include: {
      ejercicios: {
        orderBy: { orden: "asc" as const },
        include: { base: { select: { id: true, grupo: true, imagen: true, imagenFin: true, videoUrl: true, descripcion: true, updatedAt: true } } },
      },
    },
  },
  entrenador: { select: { id: true, name: true } },
};

type BaseConImagen = { id: string; imagen: string | null; imagenFin?: string | null; updatedAt: Date };

/** Las fotos subidas se guardan como data URL: al navegador le mandamos un link corto para no inflar las respuestas. */
export function urlImagen(base: BaseConImagen, campo: "imagen" | "imagenFin" = "imagen") {
  const valor = base[campo];
  if (!valor) return null;
  if (valor.startsWith("data:")) return `/api/ejercicios/${base.id}/imagen?${campo === "imagenFin" ? "f=1&" : ""}v=${base.updatedAt.getTime()}`;
  return valor;
}

type RutinaCruda = NonNullable<Awaited<ReturnType<typeof buscarRutinaActiva>>>;

function buscarRutinaActiva(clienteId: string) {
  return prisma.rutina.findFirst({
    where: { clienteId, activa: true },
    orderBy: { updatedAt: "desc" },
    include: includeRutina,
  });
}

/** Reemplaza el enlace al catálogo por la multimedia lista para mostrar. */
export function presentarRutina(rutina: RutinaCruda) {
  return {
    ...rutina,
    dias: rutina.dias.map((d) => ({
      ...d,
      ejercicios: d.ejercicios.map(({ base, ...e }) => ({
        ...e,
        media: base
          ? { grupo: base.grupo, imagen: urlImagen(base), imagenFin: urlImagen(base, "imagenFin"), videoUrl: base.videoUrl, descripcion: base.descripcion }
          : null,
      })),
    })),
  };
}

export async function rutinaActiva(clienteId: string) {
  const rutina = await buscarRutinaActiva(clienteId);
  return rutina ? presentarRutina(rutina) : null;
}

let catalogoRevisado = false;

/**
 * Si el catálogo está vacío, lo carga con los ejercicios más comunes (con fotos reales).
 * Además, una vez por arranque del servidor, completa las fotos y la técnica de esos ejercicios
 * si todavía no tienen y nadie los editó (por ejemplo, en bases creadas antes de que existieran las fotos).
 */
export async function asegurarCatalogo() {
  if ((await prisma.ejercicioBase.count()) === 0) {
    await prisma.ejercicioBase.createMany({
      data: CATALOGO_INICIAL.map((e) => ({
        nombre: e.nombre,
        clave: claveEjercicio(e.nombre),
        grupo: e.grupo,
        descripcion: e.descripcion,
        ...fotosIniciales(e.foto),
      })),
      skipDuplicates: true,
    });
    catalogoRevisado = true;
    return;
  }
  if (catalogoRevisado) return;
  catalogoRevisado = true;
  const sinFoto = await prisma.ejercicioBase.findMany({
    where: { clave: { in: CATALOGO_INICIAL.map((e) => claveEjercicio(e.nombre)) }, OR: [{ imagen: null }, { descripcion: null }] },
    select: { id: true, clave: true, imagen: true, descripcion: true, createdAt: true, updatedAt: true },
  });
  // Solo los que nadie editó todavía (si alguien les sacó la foto a propósito, se respeta)
  for (const b of sinFoto.filter((x) => x.updatedAt.getTime() - x.createdAt.getTime() < 1000)) {
    const inicial = CATALOGO_INICIAL.find((e) => claveEjercicio(e.nombre) === b.clave);
    if (!inicial) continue;
    await prisma.ejercicioBase.update({
      where: { id: b.id },
      data: {
        ...(b.imagen ? {} : fotosIniciales(inicial.foto)),
        ...(b.descripcion ? {} : { descripcion: inicial.descripcion }),
      },
    });
  }
}

const textoRutina = (max: number) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? null : v), z.string().trim().max(max).nullable().optional());

/** Rutina semanal tal como la manda el editor (entrenador o el propio cliente). */
export const esquemaRutina = z.object({
  nombre: z.string().trim().min(2, "Poné un nombre a la rutina."),
  objetivo: textoRutina(200),
  dias: z
    .array(
      z.object({
        diaSemana: z.number().int().min(0).max(6),
        titulo: textoRutina(80),
        ejercicios: z
          .array(
            z.object({
              nombre: z.string().trim().min(1, "Cada ejercicio necesita un nombre.").max(80),
              series: z.preprocess((v) => (v === "" || v == null ? null : Number(v)), z.number().int().min(0).max(100).nullable()),
              repeticiones: textoRutina(30),
              peso: textoRutina(30),
              descanso: textoRutina(30),
              notas: textoRutina(200),
            })
          )
          .min(1, "Cada día cargado necesita al menos un ejercicio."),
      })
    )
    .min(1, "Cargá al menos un día de entrenamiento.")
    .refine((dias) => new Set(dias.map((d) => d.diaSemana)).size === dias.length, "Hay días repetidos en la rutina."),
});

export type RutinaEntrada = z.infer<typeof esquemaRutina>;

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

/** Enlaza cada ejercicio con el catálogo por nombre, para mostrar su imagen y video. */
async function idsCatalogo(dias: RutinaEntrada["dias"]) {
  const claves = [...new Set(dias.flatMap((d) => d.ejercicios.map((e) => claveEjercicio(e.nombre))))];
  const catalogo = await prisma.ejercicioBase.findMany({ where: { clave: { in: claves } }, select: { id: true, clave: true } });
  return new Map(catalogo.map((c) => [c.clave, c.id]));
}

/** Los días con sus ejercicios, en el formato que espera Prisma para crearlos. */
function crearDias(dias: RutinaEntrada["dias"], idPorClave: Map<string, string>) {
  return {
    create: dias.map((d) => ({
      diaSemana: d.diaSemana,
      titulo: d.titulo ?? null,
      ejercicios: {
        create: d.ejercicios.map((e, i) => ({
          nombre: e.nombre,
          series: e.series,
          repeticiones: e.repeticiones ?? null,
          peso: e.peso ?? null,
          descanso: e.descanso ?? null,
          notas: e.notas ?? null,
          orden: i,
          baseId: idPorClave.get(claveEjercicio(e.nombre)) ?? null,
        })),
      },
    })),
  };
}

async function crearRutinaCliente(
  tx: Tx,
  clienteId: string,
  { nombre, objetivo, dias }: RutinaEntrada,
  autor: { entrenadorId: string | null; propia: boolean; origenId?: string | null },
  idPorClave: Map<string, string>
) {
  await tx.rutina.updateMany({ where: { clienteId, activa: true }, data: { activa: false } });
  return tx.rutina.create({
    data: {
      nombre,
      objetivo: objetivo ?? null,
      clienteId,
      entrenadorId: autor.entrenadorId,
      propia: autor.propia,
      origenId: autor.origenId ?? null,
      dias: crearDias(dias, idPorClave),
    },
    include: includeRutina,
  });
}

/**
 * Guarda una rutina nueva y archiva la anterior (queda como historial).
 * Cada ejercicio se enlaza con el catálogo por nombre, para mostrar su imagen y video.
 */
export async function guardarRutina(
  clienteId: string,
  rutina: RutinaEntrada,
  autor: { entrenadorId: string | null; propia: boolean; origenId?: string | null }
) {
  const idPorClave = await idsCatalogo(rutina.dias);
  return prisma.$transaction(async (tx) => presentarRutina(await crearRutinaCliente(tx, clienteId, rutina, autor, idPorClave)));
}

/** Copia una plantilla a varios clientes de una vez (a cada uno le archiva la rutina que tenía). */
export async function asignarPlantilla(
  plantillaId: string,
  clienteIds: string[],
  autor: { entrenadorId: string | null; propia: boolean }
) {
  const p = await prisma.rutina.findFirst({ where: { id: plantillaId, plantilla: true }, include: includeRutina });
  if (!p) return null;
  const rutina: RutinaEntrada = {
    nombre: p.nombre,
    objetivo: p.objetivo,
    dias: p.dias.map((d) => ({
      diaSemana: d.diaSemana,
      titulo: d.titulo,
      ejercicios: d.ejercicios.map((e) => ({
        nombre: e.nombre,
        series: e.series,
        repeticiones: e.repeticiones,
        peso: e.peso,
        descanso: e.descanso,
        notas: e.notas,
      })),
    })),
  };
  const idPorClave = await idsCatalogo(rutina.dias);
  await prisma.$transaction(async (tx) => {
    for (const id of clienteIds) await crearRutinaCliente(tx, id, rutina, { ...autor, origenId: p.id }, idPorClave);
  });
  return clienteIds.length;
}

export const NIVELES = ["principiante", "intermedio", "avanzado"] as const;

export const esquemaPlantilla = esquemaRutina.and(
  z.object({
    nivel: z.preprocess((v) => (v === "" ? null : v), z.enum(NIVELES).nullable().optional()),
    publica: z.boolean().optional(),
  })
);

/** Crea una plantilla nueva o reemplaza el contenido de una existente. */
export async function guardarPlantilla(
  id: string | null,
  { nombre, objetivo, dias, nivel, publica }: z.infer<typeof esquemaPlantilla>,
  entrenadorId: string | null
) {
  const idPorClave = await idsCatalogo(dias);
  return prisma.$transaction(async (tx) => {
    const datos = { nombre, objetivo: objetivo ?? null, nivel: nivel ?? null, publica: publica ?? true };
    if (id) {
      await tx.rutinaDia.deleteMany({ where: { rutinaId: id } });
      return tx.rutina.update({ where: { id }, data: { ...datos, dias: crearDias(dias, idPorClave) }, select: { id: true } });
    }
    return tx.rutina.create({
      data: { ...datos, plantilla: true, activa: true, entrenadorId, dias: crearDias(dias, idPorClave) },
      select: { id: true },
    });
  });
}

export async function rutinaDelDia(clienteId: string, fecha = new Date()) {
  const rutina = await rutinaActiva(clienteId);
  if (!rutina) return null;
  const dia = diaSemanaAR(fecha);
  const delDia = rutina.dias.find((d) => d.diaSemana === dia) ?? null;
  return { rutina: { id: rutina.id, nombre: rutina.nombre, objetivo: rutina.objetivo, entrenador: rutina.entrenador }, dia, delDia };
}

/** Prisma tira P2002 cuando se repite un campo único (DNI o email). */
export function mensajeErrorUnico(error: unknown) {
  const e = error as { code?: string; meta?: { target?: string[] | string } };
  if (e?.code === "P2002") {
    const campo = String(e.meta?.target ?? "");
    if (campo.includes("dni")) return "Ya existe una persona con ese DNI.";
    if (campo.includes("email")) return "Ya existe una persona con ese email.";
    return "Ya existe un registro con esos datos.";
  }
  return null;
}

const opcional = <T extends z.ZodType>(s: T) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), s.optional());

/** Alta/edición de clientes, entrenadores y administradores. */
export const esquemaPersona = z.object({
  name: z.string().trim().min(2, "Ingresá el nombre completo."),
  dni: esquemaDni,
  telefono: opcional(z.string().trim().max(30)),
  email: opcional(z.string().trim().toLowerCase().pipe(z.email("Email inválido."))),
  password: opcional(z.string().min(6, "La contraseña debe tener al menos 6 caracteres.")),
  // Sin .default(): en Zod 4 los defaults se aplican aunque el campo sea opcional,
  // y eso pisaría el rol y el estado en las ediciones parciales (PATCH).
  role: z.enum(["USER", "TRAINER", "ADMIN"]).optional(),
  activo: z.boolean().optional(),
  entrenadorId: z.preprocess((v) => (v === "" ? null : v), z.string().nullable().optional()),
});

