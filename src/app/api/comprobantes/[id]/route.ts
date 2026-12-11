// Muestra el archivo de un comprobante: al administrador o al cliente que lo mandó.
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";
import { respuestaArchivo } from "@/lib/planes";

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { sesion, error } = await exigirRol("ADMIN", "USER");
  if (error) return error;
  const { id } = await params;

  const c = await prisma.comprobante.findUnique({ where: { id }, select: { archivo: true, userId: true } });
  if (!c || (sesion.role !== "ADMIN" && c.userId !== sesion.id)) return new Response("No encontrado", { status: 404 });
  return respuestaArchivo(c.archivo, `comprobante-${id}`);
}
