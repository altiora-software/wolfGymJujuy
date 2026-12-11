// Catálogo de ejercicios: todos lo pueden ver (para armar rutinas);
// entrenadores y administradores lo editan.
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";
import { asegurarCatalogo, urlImagen } from "@/lib/datos";
import { claveEjercicio } from "@/lib/ejercicios";
import { enlazarPorNombre, esquemaEjercicioBase } from "./comun";

export const runtime = "nodejs";

const select = { id: true, nombre: true, grupo: true, descripcion: true, imagen: true, imagenFin: true, videoUrl: true, updatedAt: true, _count: { select: { ejercicios: true } } };

export async function GET() {
  const { error } = await exigirRol("USER", "TRAINER", "ADMIN");
  if (error) return error;

  await asegurarCatalogo();
  const ejercicios = await prisma.ejercicioBase.findMany({ select, orderBy: { nombre: "asc" } });
  return NextResponse.json({
    ejercicios: ejercicios.map(({ _count, ...e }) => ({ ...e, imagen: urlImagen(e), imagenFin: urlImagen(e, "imagenFin"), usos: _count.ejercicios })),
  });
}

export async function POST(req: Request) {
  const { error } = await exigirRol("TRAINER", "ADMIN");
  if (error) return error;

  const parsed = esquemaEjercicioBase.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ message: parsed.error.issues[0].message }, { status: 400 });

  const d = parsed.data;
  const clave = claveEjercicio(d.nombre);
  if (await prisma.ejercicioBase.findUnique({ where: { clave } })) {
    return NextResponse.json({ message: "Ya hay un ejercicio con ese nombre en el catálogo." }, { status: 409 });
  }

  const creado = await prisma.$transaction(async (tx) => {
    const e = await tx.ejercicioBase.create({
      data: { nombre: d.nombre, clave, grupo: d.grupo, descripcion: d.descripcion ?? null, imagen: d.imagen ?? null, imagenFin: d.imagenFin ?? null, videoUrl: d.videoUrl ?? null },
    });
    // Los ejercicios ya cargados en rutinas con ese nombre pasan a mostrar la imagen y el video
    await enlazarPorNombre(tx, e.id, d.nombre);
    return e;
  });
  return NextResponse.json({ success: true, id: creado.id }, { status: 201 });
}
