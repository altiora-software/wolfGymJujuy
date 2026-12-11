// Login con email y contraseña (pensado para el administrador).
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { firmarSesion, rutaInicio, setCookieSesion } from "@/lib/auth";
import { registrarEvento } from "@/lib/analitica";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json({ success: false, message: "Completá email y contraseña." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email: String(email).trim().toLowerCase() } });

    if (!user || !user.password || !(await bcrypt.compare(password, user.password))) {
      return NextResponse.json({ success: false, message: "Email o contraseña incorrectos." }, { status: 401 });
    }

    if (!user.activo && user.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, message: "Tu cuenta no está habilitada. Consultá en recepción." },
        { status: 403 }
      );
    }

    const token = await firmarSesion({ id: user.id, name: user.name, role: user.role });
    registrarEvento({ tipo: "login", sesion: { id: user.id, role: user.role }, req, ruta: "/login" });
    const res = NextResponse.json({
      success: true,
      redirect: rutaInicio(user.role),
      user: { id: user.id, name: user.name, role: user.role },
    });
    setCookieSesion(res, token);
    return res;
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, message: "Error interno del servidor." }, { status: 500 });
  }
}
