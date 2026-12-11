// Editar o borrar un ejercicio del catálogo (entrenadores y administradores).
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";
import { claveEjercicio } from "@/lib/ejercicios";
import { enlazarPorNombre, esquemaEjercicioBase } from "../comun";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const { error } = await exigirRol("TRAINER", "ADMIN");
  if (error) return error;
  const { id } = await params;

  const actual = await prisma.ejercicioBase.findUnique({ where: { id }, select: { id: true, imagen: true, imagenFin: true } });
  if (!actual) return NextResponse.json({ message: "Ejercicio no encontrado." }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  // Si una foto subida no cambió, el navegador manda el link corto (/api/ejercicios/...): conservamos la guardada
  const sinCambios = (v: unknown) => typeof v === "string" && v.startsWith(`/api/ejercicios/${id}/imagen`);
  const imagenSinCambios = sinCambios(body?.imagen);
  const imagenFinSinCambios = sinCambios(body?.imagenFin);
  const parsed = esquemaEjercicioBase.safeParse({
    ...body,
    imagen: imagenSinCambios ? null : body?.imagen,
    imagenFin: imagenFinSinCambios ? null : body?.imagenFin,
  });
  if (!parsed.success) return NextResponse.json({ message: parsed.error.issues[0].message }, { status: 400 });

  const d = parsed.data;
  const clave = claveEjercicio(d.nombre);
  const repetido = await prisma.ejercicioBase.findFirst({ where: { clave, NOT: { id } }, select: { id: true } });
  if (repetido) return NextResponse.json({ message: "Ya hay otro ejercicio con ese nombre en el catálogo." }, { status: 409 });

  await prisma.$transaction(async (tx) => {
    await tx.ejercicioBase.update({
      where: { id },
      data: {
        nombre: d.nombre,
        clave,
        grupo: d.grupo,
        descripcion: d.descripcion ?? null,
        imagen: imagenSinCambios ? actual.imagen : (d.imagen ?? null),
        imagenFin: imagenFinSinCambios ? actual.imagenFin : (d.imagenFin ?? null),
        videoUrl: d.videoUrl ?? null,
      },
    });
    await enlazarPorNombre(tx, id, d.nombre);
  });
  return NextResponse.json({ success: true });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { error } = await exigirRol("TRAINER", "ADMIN");
  if (error) return error;
  const { id } = await params;
  // Las rutinas no se tocan: sus ejercicios quedan, solo sin imagen ni video
  await prisma.ejercicioBase.deleteMany({ where: { id } });
  return NextResponse.json({ success: true });
}
