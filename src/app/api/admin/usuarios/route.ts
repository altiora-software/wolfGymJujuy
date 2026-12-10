// Listado y alta de clientes y entrenadores (solo administrador).
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";
import { esquemaPersona, mensajeErrorUnico } from "@/lib/datos";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const { error } = await exigirRol("ADMIN");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const rol = searchParams.get("rol") ?? "USER";
  if (!["USER", "TRAINER", "ADMIN"].includes(rol)) {
    return NextResponse.json({ message: "Rol inválido." }, { status: 400 });
  }

  const usuarios = await prisma.user.findMany({
    where: { role: rol as "USER" | "TRAINER" | "ADMIN" },
    select: {
      id: true,
      name: true,
      dni: true,
      email: true,
      telefono: true,
      role: true,
      activo: true,
      image: true,
      createdAt: true,
      entrenadorId: true,
      entrenador: { select: { id: true, name: true } },
      pagos: {
        select: { id: true, fechaPago: true, inicioMembresia: true, finMembresia: true, monto: true, metodo: true },
        orderBy: { finMembresia: "desc" },
      },
      asistencias: { select: { fecha: true }, orderBy: { fecha: "desc" }, take: 1 },
      _count: { select: { clientes: true, rutinas: { where: { activa: true } } } },
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json({ usuarios });
}

export async function POST(req: Request) {
  const { error } = await exigirRol("ADMIN");
  if (error) return error;

  const parsed = esquemaPersona.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ message: parsed.error.issues[0].message }, { status: 400 });
  }
  const { password, ...resto } = parsed.data;
  const datos = { ...resto, role: resto.role ?? "USER", activo: resto.activo ?? true };

  if (datos.role === "ADMIN" && (!datos.email || !password)) {
    return NextResponse.json({ message: "Un administrador necesita email y contraseña." }, { status: 400 });
  }

  try {
    const usuario = await prisma.user.create({
      data: {
        ...datos,
        entrenadorId: datos.role === "USER" ? datos.entrenadorId ?? null : null,
        password: password ? await bcrypt.hash(password, 10) : null,
      },
      select: { id: true },
    });
    return NextResponse.json({ success: true, usuario }, { status: 201 });
  } catch (e) {
    const msg = mensajeErrorUnico(e);
    if (msg) return NextResponse.json({ message: msg }, { status: 409 });
    console.error(e);
    return NextResponse.json({ message: "No se pudo guardar." }, { status: 500 });
  }
}
