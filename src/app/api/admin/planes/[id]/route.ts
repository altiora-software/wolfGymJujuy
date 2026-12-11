// Editar o borrar un plan (solo administrador).
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";
import { datosPlan, esquemaPlan } from "@/lib/planes";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Ctx) {
  const { error } = await exigirRol("ADMIN");
  if (error) return error;
  const { id } = await params;

  const parsed = esquemaPlan.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ message: parsed.error.issues[0].message }, { status: 400 });

  const existe = await prisma.plan.findUnique({ where: { id }, select: { id: true } });
  if (!existe) return NextResponse.json({ message: "El plan no existe." }, { status: 404 });

  const plan = await prisma.plan.update({ where: { id }, data: datosPlan(parsed.data) });
  return NextResponse.json({ plan });
}

// Los pagos viejos conservan el monto y quedan sin plan; si se quiere conservar el historial por plan, mejor ocultarlo.
export async function DELETE(_req: Request, { params }: Ctx) {
  const { error } = await exigirRol("ADMIN");
  if (error) return error;
  const { id } = await params;
  await prisma.plan.deleteMany({ where: { id } });
  return NextResponse.json({ success: true });
}
