// Kiosco de la entrada del gimnasio (teclado numérico en /ingreso).
// Valida que la persona esté habilitada, registra la asistencia y devuelve
// el recordatorio de cuota y la rutina del día.
// No abre sesión: la pantalla es compartida y nadie debe quedar logueado en ella.
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { esquemaDni, rutinaDelDia } from "@/lib/datos";
import { estadoCuota, inicioDiaAR } from "@/lib/membresia";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const parsed = esquemaDni.safeParse(String(body?.dni ?? ""));
    if (!parsed.success) {
      return NextResponse.json({ success: false, message: parsed.error.issues[0].message }, { status: 400 });
    }
    const dni = parsed.data;

    const user = await prisma.user.findUnique({
      where: { dni },
      include: { pagos: { select: { finMembresia: true } } },
    });

    if (!user || user.role === "ADMIN") {
      return NextResponse.json(
        { success: false, message: "No encontramos ese DNI. Revisalo o consultá en recepción." },
        { status: 404 }
      );
    }

    if (!user.activo) {
      return NextResponse.json(
        { success: false, motivo: "inactivo", message: `${user.name}, tu cuenta no está habilitada. Acercate a recepción.` },
        { status: 403 }
      );
    }

    const cuota = user.role === "USER" ? estadoCuota(user.pagos) : null;

    if (cuota && (cuota.estado === "vencida" || cuota.estado === "sin_pagos")) {
      return NextResponse.json(
        {
          success: false,
          motivo: "cuota",
          message:
            cuota.estado === "vencida"
              ? `${user.name}, tu cuota está vencida. Pasá por recepción para renovarla.`
              : `${user.name}, todavía no tenés una cuota registrada. Pasá por recepción.`,
        },
        { status: 403 }
      );
    }

    // Registramos la asistencia (una sola vez por día)
    const yaIngreso = await prisma.asistencia.findFirst({
      where: { userId: user.id, fecha: { gte: inicioDiaAR() } },
    });
    if (!yaIngreso) {
      await prisma.asistencia.create({ data: { userId: user.id } });
    }

    const rutina = user.role === "USER" ? await rutinaDelDia(user.id) : null;

    return NextResponse.json({
      success: true,
      user: { id: user.id, name: user.name, role: user.role },
      yaIngresoHoy: Boolean(yaIngreso),
      cuota: cuota && { estado: cuota.estado, vence: cuota.vence, diasRestantes: cuota.diasRestantes },
      rutina,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, message: "Error interno del servidor." }, { status: 500 });
  }
}
