// src/proxy.ts (en Next 16 "middleware" pasó a llamarse "proxy")
// Protege los paneles según el rol guardado en la sesión.
import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || "secret_key");

const inicioPorRol: Record<string, string> = {
  ADMIN: "/dashboard/admin",
  TRAINER: "/dashboard/trainer",
  USER: "/dashboard/user",
};

export async function proxy(request: NextRequest) {
  const token = request.cookies.get("token")?.value;
  const login = new URL("/login", request.url);

  if (!token) return NextResponse.redirect(login);

  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    const role = payload.role as "ADMIN" | "TRAINER" | "USER";
    const pathname = request.nextUrl.pathname;

    const permitido =
      (pathname.startsWith("/dashboard/admin") && role === "ADMIN") ||
      // El administrador también puede entrar al panel de entrenadores para armar rutinas
      (pathname.startsWith("/dashboard/trainer") && (role === "TRAINER" || role === "ADMIN")) ||
      (pathname.startsWith("/dashboard/user") && role === "USER");

    if (!permitido) {
      return NextResponse.redirect(new URL(inicioPorRol[role] ?? "/login", request.url));
    }
    return NextResponse.next();
  } catch {
    return NextResponse.redirect(login);
  }
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
