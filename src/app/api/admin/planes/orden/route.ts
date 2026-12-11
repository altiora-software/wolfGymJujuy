// Guardar el orden en que se muestran los planes (solo administrador).
import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";

export const runtime = "nodejs";

export async function PUT(req: Request) {
  const { error } = await exigirRol("ADMIN");
  if (error) return error;

  const parsed = z.object({ ids: z.array(z.string()).min(1).max(100) }).safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ message: "Orden inválido." }, { status: 400 });

  await prisma.$transaction(parsed.data.ids.map((id, orden) => prisma.plan.updateMany({ where: { id }, data: { orden } })));
  return NextResponse.json({ success: true });
}
