// Sirve la foto subida de un ejercicio (?f=1 para la del final del movimiento) del catálogo (guardada como data URL).
// Es pública porque también se ve en la pantalla de ingreso, que no tiene sesión.
import prisma from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const fin = new URL(req.url).searchParams.get("f") === "1";
  const e = await prisma.ejercicioBase.findUnique({ where: { id }, select: { imagen: true, imagenFin: true } });
  const m = (fin ? e?.imagenFin : e?.imagen)?.match(/^data:(image\/[\w+.-]+);base64,(.+)$/);
  if (!m) return new Response("Sin imagen", { status: 404 });

  return new Response(Buffer.from(m[2], "base64"), {
    headers: {
      "Content-Type": m[1],
      // La URL lleva la fecha de modificación (?v=...), así que se puede cachear sin miedo
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
