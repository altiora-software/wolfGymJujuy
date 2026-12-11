// Ver, crear ("nueva"), editar y borrar una plantilla de rutina.
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";
import { esquemaPlantilla, guardarPlantilla, includeRutina, presentarRutina } from "@/lib/datos";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { sesion, error } = await exigirRol("ADMIN", "TRAINER", "USER");
  if (error) return error;
  const { id } = await params;
  if (id === "nueva") return NextResponse.json({ rutina: null });

  const rutina = await prisma.rutina.findFirst({
    where: { id, plantilla: true, ...(sesion.role === "USER" ? { publica: true } : {}) },
    include: includeRutina,
  });
  if (!rutina) return NextResponse.json({ message: "No encontramos esa rutina." }, { status: 404 });
  return NextResponse.json({ rutina: presentarRutina(rutina) });
}

export async function PUT(req: Request, { params }: Ctx) {
  const { sesion, error } = await exigirRol("ADMIN", "TRAINER");
  if (error) return error;
  const { id } = await params;

  const parsed = esquemaPlantilla.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ message: parsed.error.issues[0].message }, { status: 400 });

  if (id !== "nueva" && !(await prisma.rutina.findFirst({ where: { id, plantilla: true }, select: { id: true } }))) {
    return NextResponse.json({ message: "No encontramos esa rutina." }, { status: 404 });
  }
  const guardada = await guardarPlantilla(id === "nueva" ? null : id, parsed.data, sesion.role === "TRAINER" ? sesion.id : null);
  return NextResponse.json({ success: true, id: guardada.id });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { error } = await exigirRol("ADMIN", "TRAINER");
  if (error) return error;
  const { id } = await params;
  // Las rutinas que ya se copiaron a clientes no se tocan: solo pierden el enlace a la plantilla
  await prisma.rutina.deleteMany({ where: { id, plantilla: true } });
  return NextResponse.json({ success: true });
}
