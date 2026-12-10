// src/lib/datos.ts
// Consultas y validaciones compartidas entre rutas de la API (solo servidor).
import { z } from "zod";
import prisma from "@/lib/prisma";
import { diaSemanaAR } from "@/lib/membresia";

export function normalizarDni(valor: unknown) {
  return String(valor ?? "").replace(/\D/g, "");
}

export const esquemaDni = z
  .string()
  .transform(normalizarDni)
  .refine((v) => v.length >= 7 && v.length <= 9, "El DNI debe tener entre 7 y 9 números.");

/** Incluye todo lo necesario para mostrar una rutina completa. */
export const includeRutina = {
  dias: {
    orderBy: { diaSemana: "asc" as const },
    include: { ejercicios: { orderBy: { orden: "asc" as const } } },
  },
  entrenador: { select: { id: true, name: true } },
};

export async function rutinaActiva(clienteId: string) {
  return prisma.rutina.findFirst({
    where: { clienteId, activa: true },
    orderBy: { updatedAt: "desc" },
    include: includeRutina,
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

