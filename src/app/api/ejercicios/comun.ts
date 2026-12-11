// Validación y ayudas para el catálogo de ejercicios (alta y edición).
import { z } from "zod";
import prisma from "@/lib/prisma";
import { GRUPOS, claveEjercicio } from "@/lib/ejercicios";

const opcional = <T extends z.ZodType>(s: T) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? null : v), s.nullable().optional());

// Las fotos subidas llegan ya achicadas desde el navegador (unos 50 KB); dejamos margen.
const MAX_DATA_URL = 600_000;

// Link externo, foto incluida en la app (/ejercicios/...) o foto subida (data URL ya achicada)
const imagenValida = opcional(
  z
    .string()
    .trim()
    .refine(
      (v) =>
        (/^https?:\/\//i.test(v) && v.length <= 1000) ||
        /^\/ejercicios\/[\w-]+\.(webp|jpe?g|png|gif)$/.test(v) ||
        (/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(v) && v.length <= MAX_DATA_URL),
      "La imagen tiene que ser un link (https://...) o una foto de hasta unos 400 KB."
    )
);

export const esquemaEjercicioBase = z.object({
  nombre: z.string().trim().min(2, "Poné el nombre del ejercicio.").max(80),
  grupo: z.enum(Object.keys(GRUPOS) as [keyof typeof GRUPOS, ...(keyof typeof GRUPOS)[]]),
  descripcion: opcional(z.string().trim().max(500)),
  imagen: imagenValida,
  imagenFin: imagenValida,
  videoUrl: opcional(z.string().trim().max(1000).regex(/^https?:\/\//i, "El video tiene que ser un link (https://...).")),
});

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

/** Enlaza con el catálogo los ejercicios de rutinas que se llaman igual y todavía no tienen enlace. */
export async function enlazarPorNombre(tx: Tx, baseId: string, nombre: string) {
  const clave = claveEjercicio(nombre);
  const sueltos = await tx.ejercicio.findMany({ where: { baseId: null, nombre: { equals: nombre.trim(), mode: "insensitive" } }, select: { id: true, nombre: true } });
  const ids = sueltos.filter((s) => claveEjercicio(s.nombre) === clave).map((s) => s.id);
  if (ids.length) await tx.ejercicio.updateMany({ where: { id: { in: ids } }, data: { baseId } });
}
