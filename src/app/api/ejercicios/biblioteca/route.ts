// Biblioteca abierta de ejercicios (Free Exercise DB, dominio público, ~870 ejercicios con fotos).
// GET: lista para buscar desde el panel. POST: copia un ejercicio (con sus dos fotos) a nuestro catálogo.
import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";
import { BIBLIOTECA_IMAGENES, BIBLIOTECA_JSON, GRUPOS, claveEjercicio } from "@/lib/ejercicios";
import { enlazarPorNombre } from "../comun";

export const runtime = "nodejs";

type Original = {
  id: string;
  name: string;
  category: string;
  equipment: string | null;
  level: string;
  primaryMuscles: string[];
  images: string[];
};

export type EjercicioBiblioteca = {
  id: string;
  nombre: string;
  musculo: string | null;
  equipo: string | null;
  categoria: string;
  nivel: string;
  imagenes: string[];
};

async function cargarBiblioteca(): Promise<EjercicioBiblioteca[]> {
  // Se guarda en caché un día: el archivo pesa ~1 MB y casi no cambia
  const res = await fetch(BIBLIOTECA_JSON, { next: { revalidate: 86400 } });
  if (!res.ok) throw new Error("No se pudo descargar la biblioteca de ejercicios.");
  const datos = (await res.json()) as Original[];
  return datos
    .filter((e) => e.images?.length)
    .map((e) => ({
      id: e.id,
      nombre: e.name,
      musculo: e.primaryMuscles?.[0] ?? null,
      equipo: e.equipment,
      categoria: e.category,
      nivel: e.level,
      imagenes: e.images.slice(0, 2).map((i) => BIBLIOTECA_IMAGENES + i),
    }));
}

export async function GET() {
  const { error } = await exigirRol("TRAINER", "ADMIN");
  if (error) return error;
  try {
    return NextResponse.json({ ejercicios: await cargarBiblioteca() });
  } catch (e) {
    return NextResponse.json({ message: (e as Error).message }, { status: 502 });
  }
}

const esquemaImportar = z.object({
  id: z.string().min(1),
  nombre: z.string().trim().min(2, "Poné el nombre del ejercicio.").max(80),
  grupo: z.enum(Object.keys(GRUPOS) as [keyof typeof GRUPOS, ...(keyof typeof GRUPOS)[]]),
  descripcion: z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? null : v), z.string().trim().max(500).nullable().optional()),
});

/** Descarga una foto de la biblioteca y la devuelve como data URL (así no dependemos del sitio externo). */
async function comoDataUrl(url: string) {
  const res = await fetch(url);
  if (!res.ok) return null;
  const tipo = res.headers.get("content-type")?.split(";")[0] || "image/jpeg";
  if (!tipo.startsWith("image/")) return null;
  const bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.length > 400_000) return null;
  return `data:${tipo};base64,${bytes.toString("base64")}`;
}

export async function POST(req: Request) {
  const { error } = await exigirRol("TRAINER", "ADMIN");
  if (error) return error;

  const parsed = esquemaImportar.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ message: parsed.error.issues[0].message }, { status: 400 });
  const d = parsed.data;

  const clave = claveEjercicio(d.nombre);
  if (await prisma.ejercicioBase.findUnique({ where: { clave } })) {
    return NextResponse.json({ message: "Ya hay un ejercicio con ese nombre en el catálogo. Cambiale el nombre." }, { status: 409 });
  }

  let original: EjercicioBiblioteca | undefined;
  try {
    original = (await cargarBiblioteca()).find((e) => e.id === d.id);
  } catch (e) {
    return NextResponse.json({ message: (e as Error).message }, { status: 502 });
  }
  if (!original) return NextResponse.json({ message: "Ese ejercicio no está en la biblioteca." }, { status: 404 });

  const [imagen, imagenFin] = await Promise.all(original.imagenes.map(comoDataUrl));
  if (!imagen) return NextResponse.json({ message: "No se pudieron descargar las fotos. Probá de nuevo." }, { status: 502 });

  const creado = await prisma.$transaction(async (tx) => {
    const e = await tx.ejercicioBase.create({
      data: { nombre: d.nombre, clave, grupo: d.grupo, descripcion: d.descripcion ?? null, imagen, imagenFin: imagenFin ?? null },
    });
    await enlazarPorNombre(tx, e.id, d.nombre);
    return e;
  });
  return NextResponse.json({ success: true, id: creado.id }, { status: 201 });
}
