// Progreso del cliente: ver su evolución y marcar los ejercicios de hoy.
import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";
import { ESTADOS, registrarHoy, resumenProgreso } from "@/lib/progreso";
import { registrarEvento } from "@/lib/analitica";

export const runtime = "nodejs";

export async function GET() {
  const { sesion, error } = await exigirRol("USER");
  if (error) return error;
  const dias = await prisma.rutinaDia.count({ where: { rutina: { clienteId: sesion.id, activa: true } } });
  return NextResponse.json(await resumenProgreso(sesion.id, dias));
}

const numero = (max: number) =>
  z.preprocess((v) => (v === "" || v == null ? null : Number(String(v).replace(",", "."))), z.number().min(0).max(max).nullable().optional());

const esquema = z.object({
  nombre: z.string().trim().min(1).max(80),
  estado: z.enum(ESTADOS),
  seriesHechas: z.preprocess((v) => (v === "" || v == null ? null : Number(v)), z.number().int().min(0).max(100).nullable().optional()),
  peso: numero(1000),
  reps: z.preprocess((v) => (v === "" || v == null ? null : Number(v)), z.number().int().min(0).max(1000).nullable().optional()),
});

export async function PUT(req: Request) {
  const { sesion, error } = await exigirRol("USER");
  if (error) return error;
  const parsed = esquema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ message: "Revisá el peso y las repeticiones." }, { status: 400 });
  const registro = await registrarHoy(sesion.id, parsed.data);
  registrarEvento({ tipo: "ejercicio_marcado", sesion, req, datos: { ejercicio: parsed.data.nombre, estado: parsed.data.estado } });
  return NextResponse.json({ success: true, registro });
}
