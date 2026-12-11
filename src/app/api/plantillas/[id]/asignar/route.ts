// Asignar una plantilla a uno o varios clientes (entrenadores y admin).
import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";
import { asignarPlantilla } from "@/lib/datos";
import { registrarEvento } from "@/lib/analitica";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  const { sesion, error } = await exigirRol("ADMIN", "TRAINER");
  if (error) return error;
  const { id } = await params;

  const parsed = z.object({ clientes: z.array(z.string()).min(1, "Elegí al menos un cliente.").max(1000) }).safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ message: parsed.error.issues[0].message }, { status: 400 });

  const clientes = await prisma.user.findMany({
    where: { id: { in: parsed.data.clientes }, role: "USER" },
    select: { id: true, entrenadorId: true },
  });
  const n = await asignarPlantilla(
    id,
    clientes.map((c) => c.id),
    { entrenadorId: sesion.role === "TRAINER" ? sesion.id : null, propia: false }
  );
  if (n == null) return NextResponse.json({ message: "No encontramos esa rutina." }, { status: 404 });
  registrarEvento({ tipo: "plantilla_asignada", sesion, req, datos: { plantillaId: id, clientes: n } });

  // Igual que al armar una rutina: si el cliente no tenía entrenador, queda con quien se la asignó
  if (sesion.role === "TRAINER") {
    const sinEntrenador = clientes.filter((c) => !c.entrenadorId).map((c) => c.id);
    if (sinEntrenador.length) await prisma.user.updateMany({ where: { id: { in: sinEntrenador } }, data: { entrenadorId: sesion.id } });
  }
  return NextResponse.json({ success: true, asignadaA: n });
}
