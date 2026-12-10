import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const { email, password, name } = await req.json();
    // El registro público siempre crea clientes; los roles los asigna el administrador.
    const role = "USER" as const;

    if (!email || !password || !name ) {
      return NextResponse.json(
        { success: false, message: "Faltan campos obligatorios." },
        { status: 400 }
      );
    }

    // Verificar si ya existe
    const existingUser = await prisma.user.findUnique({ where: { email } });

    if (existingUser) {
      return NextResponse.json(
        { success: false, message: "Este correo ya está registrado." },
        { status: 400 }
      );
    }

    // Encriptar contraseña
    const hashedPassword = await bcrypt.hash(password, 10);

    // Crear usuario
    const newUser = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Usuario creado correctamente.",
      user: {
        id: newUser.id,
        email: newUser.email,
        role: newUser.role,
      },
    });
  } catch (errorRaw) {
    const error = errorRaw as Error;
    return NextResponse.json(
      { success: false, message: error.message || "Error del servidor." },
      { status: 500 }
    );
  }
}
