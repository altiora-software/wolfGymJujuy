// Edición, activación y baja de una persona (solo administrador).
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";
import { esquemaPersona, mensajeErrorUnico } from "@/lib/datos";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const { sesion, error } = await exigirRol("ADMIN");
  if (error) return error;
  const { id } = await params;

  const body = await req.json().catch(() => ({}));
  const parsed = esquemaPersona.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: parsed.error.issues[0].message }, { status: 400 });
  }
  const { password, ...resto } = parsed.data;
  // Si mandan un campo opcional vacío, lo borramos
  const datos = {
    ...resto,
    ...(body?.telefono === "" ? { telefono: null } : {}),
    ...(body?.email === "" ? { email: null } : {}),
  };

  if (id === sesion.id && (datos.activo === false || (datos.role && datos.role !== "ADMIN"))) {
    return NextResponse.json({ message: "No podés desactivarte ni quitarte el rol de administrador." }, { status: 400 });
  }

  try {
    const usuario = await prisma.user.update({
      where: { id },
      data: {
        ...datos,
        ...(password ? { password: await bcrypt.hash(password, 10) } : {}),
      },
      select: { id: true, activo: true },
    });
    return NextResponse.json({ success: true, usuario });
  } catch (e) {
    const msg = mensajeErrorUnico(e);
    if (msg) return NextResponse.json({ message: msg }, { status: 409 });
    console.error(e);
    return NextResponse.json({ message: "No se pudo guardar." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { sesion, error } = await exigirRol("ADMIN");
  if (error) return error;
  const { id } = await params;
  if (id === sesion.id) {
    return NextResponse.json({ message: "No podés eliminar tu propia cuenta." }, { status: 400 });
  }
  try {
    await prisma.user.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ message: "No se pudo eliminar." }, { status: 500 });
  }
}
