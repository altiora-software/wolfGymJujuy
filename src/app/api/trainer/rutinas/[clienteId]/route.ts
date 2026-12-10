// Ver y guardar la rutina de un cliente (entrenadores y administrador).
import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";
import { includeRutina, rutinaActiva } from "@/lib/datos";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ clienteId: string }> };

const texto = (max: number) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? null : v), z.string().trim().max(max).nullable().optional());

const esquemaRutina = z.object({
  nombre: z.string().trim().min(2, "Poné un nombre a la rutina."),
  objetivo: texto(200),
  dias: z
    .array(
      z.object({
        diaSemana: z.number().int().min(0).max(6),
        titulo: texto(80),
        ejercicios: z
          .array(
            z.object({
              nombre: z.string().trim().min(1, "Cada ejercicio necesita un nombre."),
              series: z.preprocess((v) => (v === "" || v == null ? null : Number(v)), z.number().int().min(0).max(100).nullable()),
              repeticiones: texto(30),
              peso: texto(30),
              descanso: texto(30),
              notas: texto(200),
            })
          )
          .min(1, "Cada día cargado necesita al menos un ejercicio."),
      })
    )
    .min(1, "Cargá al menos un día de entrenamiento."),
});

async function cargarCliente(clienteId: string) {
  return prisma.user.findFirst({
    where: { id: clienteId, role: "USER" },
    select: { id: true, name: true, dni: true, entrenadorId: true },
  });
}

export async function GET(_req: Request, { params }: Ctx) {
  const { error } = await exigirRol("TRAINER", "ADMIN");
  if (error) return error;
  const { clienteId } = await params;

  const cliente = await cargarCliente(clienteId);
  if (!cliente) return NextResponse.json({ message: "Cliente no encontrado." }, { status: 404 });

  return NextResponse.json({ cliente, rutina: await rutinaActiva(clienteId) });
}

export async function PUT(req: Request, { params }: Ctx) {
  const { sesion, error } = await exigirRol("TRAINER", "ADMIN");
  if (error) return error;
  const { clienteId } = await params;

  const cliente = await cargarCliente(clienteId);
  if (!cliente) return NextResponse.json({ message: "Cliente no encontrado." }, { status: 404 });

  const parsed = esquemaRutina.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ message: parsed.error.issues[0].message }, { status: 400 });
  }
  const { nombre, objetivo, dias } = parsed.data;
  if (new Set(dias.map((d) => d.diaSemana)).size !== dias.length) {
    return NextResponse.json({ message: "Hay días repetidos en la rutina." }, { status: 400 });
  }

  // Guardamos una rutina nueva y archivamos la anterior (queda como historial)
  const rutina = await prisma.$transaction(async (tx) => {
    await tx.rutina.updateMany({ where: { clienteId, activa: true }, data: { activa: false } });
    const nueva = await tx.rutina.create({
      data: {
        nombre,
        objetivo: objetivo ?? null,
        clienteId,
        entrenadorId: sesion.role === "TRAINER" ? sesion.id : null,
        dias: {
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
              })),
            },
          })),
        },
      },
      include: includeRutina,
    });
    // Si el cliente no tenía entrenador asignado, queda asignado a quien le armó la rutina
    if (sesion.role === "TRAINER" && !cliente.entrenadorId) {
      await tx.user.update({ where: { id: clienteId }, data: { entrenadorId: sesion.id } });
    }
    return nueva;
  });

  return NextResponse.json({ success: true, rutina });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { error } = await exigirRol("TRAINER", "ADMIN");
  if (error) return error;
  const { clienteId } = await params;
  await prisma.rutina.updateMany({ where: { clienteId, activa: true }, data: { activa: false } });
  return NextResponse.json({ success: true });
}
