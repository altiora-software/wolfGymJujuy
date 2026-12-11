// Rutina libre: el cliente arma o cambia su propia rutina, sin necesidad de entrenador.
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";
import { esquemaRutina, guardarRutina, rutinaActiva } from "@/lib/datos";
import { registrarEvento } from "@/lib/analitica";

export const runtime = "nodejs";

export async function GET() {
  const { sesion, error } = await exigirRol("USER");
  if (error) return error;

  const cliente = await prisma.user.findUnique({ where: { id: sesion.id }, select: { id: true, name: true, dni: true } });
  if (!cliente) return NextResponse.json({ message: "Usuario no encontrado." }, { status: 404 });

  return NextResponse.json({ cliente, rutina: await rutinaActiva(sesion.id) });
}

export async function PUT(req: Request) {
  const { sesion, error } = await exigirRol("USER");
  if (error) return error;

  const parsed = esquemaRutina.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ message: parsed.error.issues[0].message }, { status: 400 });
  }

  const rutina = await guardarRutina(sesion.id, parsed.data, { entrenadorId: null, propia: true });
  registrarEvento({ tipo: "rutina_propia", sesion, req });
  return NextResponse.json({ success: true, rutina });
}
