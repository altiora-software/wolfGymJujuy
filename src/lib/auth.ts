// src/lib/auth.ts
// Helpers de sesión (JWT en cookie httpOnly). Se usan desde las rutas de la API.
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export type Rol = "ADMIN" | "TRAINER" | "USER";

export type Sesion = {
  id: string;
  name: string;
  role: Rol;
};

export const COOKIE_SESION = "token";

const secret = () => new TextEncoder().encode(process.env.JWT_SECRET || "secret_key");

export async function firmarSesion(sesion: Sesion, duracion = "7d") {
  return new SignJWT({ ...sesion })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(duracion)
    .sign(secret());
}

export async function verificarToken(token: string): Promise<Sesion | null> {
  try {
    const { payload } = await jwtVerify(token, secret());
    return {
      id: payload.id as string,
      name: (payload.name as string) ?? "",
      role: payload.role as Rol,
    };
  } catch {
    return null;
  }
}

export async function obtenerSesion(): Promise<Sesion | null> {
  const store = await cookies();
  const token = store.get(COOKIE_SESION)?.value;
  if (!token) return null;
  return verificarToken(token);
}

/**
 * Devuelve la sesión si el rol está permitido, o una respuesta 401/403 lista para retornar.
 */
export async function exigirRol(
  ...roles: Rol[]
): Promise<{ sesion: Sesion; error?: undefined } | { sesion?: undefined; error: NextResponse }> {
  const sesion = await obtenerSesion();
  if (!sesion) {
    return { error: NextResponse.json({ message: "Iniciá sesión para continuar." }, { status: 401 }) };
  }
  if (!roles.includes(sesion.role)) {
    return { error: NextResponse.json({ message: "No tenés permiso para esto." }, { status: 403 }) };
  }
  return { sesion };
}

export function setCookieSesion(res: NextResponse, token: string, maxAgeSegundos = 60 * 60 * 24 * 7) {
  res.cookies.set(COOKIE_SESION, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSegundos,
  });
}

export function rutaInicio(role: Rol) {
  if (role === "ADMIN") return "/dashboard/admin";
  if (role === "TRAINER") return "/dashboard/trainer";
  return "/dashboard/user";
}
