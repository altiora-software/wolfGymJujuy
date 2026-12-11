// Subir (o bajar) todos los precios un porcentaje de una vez (solo administrador).
import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";

export const runtime = "nodejs";

const esquema = z.object({
  porcentaje: z.coerce.number().min(-90, "No se puede bajar más de 90%.").max(500, "Máximo 500%.").refine((v) => v !== 0, "Poné un porcentaje distinto de 0."),
  // Redondear al múltiplo de... (1 = sin redondeo)
  redondeo: z.coerce.number().int().refine((v) => [1, 10, 50, 100, 500, 1000].includes(v), "Redondeo inválido.").default(100),
  ids: z.array(z.string()).optional(),
});

export async function POST(req: Request) {
  const { error } = await exigirRol("ADMIN");
  if (error) return error;

  const parsed = esquema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ message: parsed.error.issues[0].message }, { status: 400 });
  const { porcentaje, redondeo, ids } = parsed.data;

  const planes = await prisma.plan.findMany({ where: ids?.length ? { id: { in: ids } } : {}, select: { id: true, precio: true } });
  await prisma.$transaction(
    planes.map((p) =>
      prisma.plan.update({
        where: { id: p.id },
        data: { precio: Math.max(0, Math.round((p.precio * (1 + porcentaje / 100)) / redondeo) * redondeo) },
      })
    )
  );
  return NextResponse.json({ actualizados: planes.length });
}
