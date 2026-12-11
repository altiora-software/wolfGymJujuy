// Recibe las "vistas" que manda el navegador cada vez que se abre una pantalla
// (web pública y paneles). La sesión se toma de la cookie: el navegador no puede inventar quién es.
import { NextResponse } from "next/server";
import { z } from "zod";
import { esBot, registrarEvento } from "@/lib/analitica";

export const runtime = "nodejs";

const esquema = z.object({
  ruta: z.string().trim().min(1).max(200).startsWith("/"),
  visitante: z.string().trim().max(64).optional(),
  instalada: z.boolean().optional(),
});

export async function POST(req: Request) {
  // sendBeacon manda text/plain: se lee como texto y se parsea a mano
  const texto = await req.text().catch(() => "");
  let cuerpo: unknown = {};
  try {
    cuerpo = JSON.parse(texto || "{}");
  } catch {
    // cuerpo inválido: se ignora
  }
  const parsed = esquema.safeParse(cuerpo);
  if (!parsed.success || esBot(req.headers.get("user-agent"))) {
    return new NextResponse(null, { status: 204 });
  }
  registrarEvento({ tipo: "vista", req, ...parsed.data });
  return new NextResponse(null, { status: 204 });
}
