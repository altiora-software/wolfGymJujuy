// El cliente manda el comprobante de una transferencia y ve los que ya mandó.
import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";
import { MAX_COMPROBANTE, REGEX_ARCHIVO } from "@/lib/planes";
import { registrarEvento } from "@/lib/analitica";

export const runtime = "nodejs";

const seleccion = { id: true, planNombre: true, monto: true, nota: true, estado: true, motivo: true, createdAt: true, revisadoAt: true } as const;

export async function GET() {
  const { sesion, error } = await exigirRol("USER");
  if (error) return error;
  const comprobantes = await prisma.comprobante.findMany({
    where: { userId: sesion.id },
    select: seleccion,
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  return NextResponse.json({ comprobantes });
}

const esquema = z.object({
  planId: z.string().min(1, "Elegí un plan."),
  archivo: z
    .string()
    .max(MAX_COMPROBANTE, "El archivo es muy pesado (máx. 3 MB). Probá con una foto o captura.")
    .regex(REGEX_ARCHIVO, "Subí una foto (JPG, PNG) o un PDF del comprobante."),
  nota: z.string().trim().max(300, "La nota es muy larga (máx. 300).").optional(),
});

export async function POST(req: Request) {
  const { sesion, error } = await exigirRol("USER");
  if (error) return error;

  const parsed = esquema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ message: parsed.error.issues[0].message }, { status: 400 });
  const { planId, archivo, nota } = parsed.data;

  const plan = await prisma.plan.findFirst({ where: { id: planId, activo: true } });
  if (!plan) return NextResponse.json({ message: "Ese plan ya no está disponible. Recargá la página." }, { status: 400 });

  const pendientes = await prisma.comprobante.count({ where: { userId: sesion.id, estado: "PENDIENTE" } });
  if (pendientes >= 3) {
    return NextResponse.json({ message: "Ya tenés 3 comprobantes esperando revisión. Esperá a que los revisemos." }, { status: 429 });
  }

  const comprobante = await prisma.comprobante.create({
    data: { userId: sesion.id, planId: plan.id, planNombre: plan.nombre, monto: plan.precio, archivo, nota: nota || null },
    select: seleccion,
  });
  registrarEvento({ tipo: "comprobante_enviado", sesion, req, datos: { plan: plan.nombre, monto: plan.precio } });
  return NextResponse.json({ comprobante }, { status: 201 });
}
