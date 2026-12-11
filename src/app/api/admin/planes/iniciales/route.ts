// Carga los planes que tenía la web, para no arrancar de cero (solo si no hay ninguno).
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";
import { PLANES_INICIALES } from "@/lib/planes";

export const runtime = "nodejs";

export async function POST() {
  const { error } = await exigirRol("ADMIN");
  if (error) return error;

  if ((await prisma.plan.count()) > 0) {
    return NextResponse.json({ message: "Ya hay planes cargados." }, { status: 409 });
  }
  await prisma.plan.createMany({ data: PLANES_INICIALES.map((p, orden) => ({ ...p, orden })) });
  return NextResponse.json({ creados: PLANES_INICIALES.length }, { status: 201 });
}
