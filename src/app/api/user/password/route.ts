// Cambio de la contraseña propia (cualquier rol con sesión iniciada).
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";

export const runtime = "nodejs";

/** Dice si la cuenta ya tiene contraseña (para pedir la actual o no) y si tiene email para usarla. */
export async function GET() {
  const { sesion, error } = await exigirRol("ADMIN", "TRAINER", "USER");
  if (error) return error;
  const user = await prisma.user.findUnique({ where: { id: sesion.id }, select: { password: true, email: true } });
  if (!user) return NextResponse.json({ message: "No encontramos tu cuenta." }, { status: 404 });
  return NextResponse.json({ tienePassword: Boolean(user.password), email: user.email });
}

const esquema = z.object({
  actual: z.string().optional(),
  nueva: z.string().min(6, "La contraseña debe tener al menos 6 caracteres.").max(100),
});

export async function POST(req: Request) {
  const { sesion, error } = await exigirRol("ADMIN", "TRAINER", "USER");
  if (error) return error;

  const parsed = esquema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ message: parsed.error.issues[0].message }, { status: 400 });
  }
  const { actual, nueva } = parsed.data;

  const user = await prisma.user.findUnique({ where: { id: sesion.id }, select: { password: true } });
  if (!user) return NextResponse.json({ message: "No encontramos tu cuenta." }, { status: 404 });

  // Si ya tenía contraseña, hay que confirmar la actual
  if (user.password && !(actual && (await bcrypt.compare(actual, user.password)))) {
    return NextResponse.json({ message: "La contraseña actual no es correcta." }, { status: 400 });
  }

  await prisma.user.update({
    where: { id: sesion.id },
    data: { password: await bcrypt.hash(nueva, 10), resetToken: null, resetTokenExpiry: null },
  });
  return NextResponse.json({ success: true });
}
