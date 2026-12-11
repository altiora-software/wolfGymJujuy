// Inicio de sesión con DNI para clientes y entrenadores (desde su propio celular o compu).
// Abre la sesión y lleva a su panel. No registra asistencia: eso se hace en el kiosco de la entrada.
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { firmarSesion, rutaInicio, setCookieSesion } from "@/lib/auth";
import { esquemaDni } from "@/lib/datos";
import { registrarEvento } from "@/lib/analitica";

export const runtime = "nodejs";

const DIAS_SESION = 30;

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const parsed = esquemaDni.safeParse(String(body?.dni ?? ""));
    if (!parsed.success) {
      return NextResponse.json({ success: false, message: parsed.error.issues[0].message }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { dni: parsed.data } });

    if (!user || user.role === "ADMIN") {
      return NextResponse.json(
        { success: false, message: "No encontramos ese DNI. Revisalo o consultá en recepción." },
        { status: 404 }
      );
    }

    if (!user.activo) {
      return NextResponse.json(
        { success: false, message: `${user.name}, tu cuenta no está habilitada. Acercate a recepción.` },
        { status: 403 }
      );
    }

    // Con la cuota vencida igual puede entrar a su panel: ahí ve el aviso para renovarla.
    const token = await firmarSesion({ id: user.id, name: user.name, role: user.role }, `${DIAS_SESION}d`);
    registrarEvento({ tipo: "login_dni", sesion: { id: user.id, role: user.role }, req, ruta: "/login" });
    const res = NextResponse.json({ success: true, redirect: rutaInicio(user.role) });
    setCookieSesion(res, token, 60 * 60 * 24 * DIAS_SESION);
    return res;
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, message: "Error interno del servidor." }, { status: 500 });
  }
}
