// Kiosco de la entrada del gimnasio (/ingreso).
// GET: lo que la pantalla necesita mostrar (modo, título y mensaje).
// POST: con el DNI marca la entrada (o la salida, si el modo es "entrada y salida"
// y la persona ya estaba adentro). Valida que esté habilitada y con la cuota al día,
// y devuelve el recordatorio de cuota y la rutina del día según la configuración.
// No abre sesión: la pantalla es compartida y nadie debe quedar logueado en ella.
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { esquemaDni, rutinaDelDia } from "@/lib/datos";
import { estadoCuota, inicioDiaAR } from "@/lib/membresia";
import { obtenerConfiguracion } from "@/lib/configuracion";
import { motivacionCliente } from "@/lib/motivacion";
import { registrarEvento } from "@/lib/analitica";

export const runtime = "nodejs";

export async function GET() {
  const { modoIngreso, tituloKiosco, mensajeKiosco } = await obtenerConfiguracion();
  return NextResponse.json({ modoIngreso, tituloKiosco, mensajeKiosco });
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const parsed = esquemaDni.safeParse(String(body?.dni ?? ""));
    if (!parsed.success) {
      return NextResponse.json({ success: false, message: parsed.error.issues[0].message }, { status: 400 });
    }

    const [user, config] = await Promise.all([
      prisma.user.findUnique({ where: { dni: parsed.data }, include: { pagos: { select: { finMembresia: true } } } }),
      obtenerConfiguracion(),
    ]);

    if (!user || user.role === "ADMIN") {
      return NextResponse.json(
        { success: false, message: "No encontramos ese DNI. Revisalo o consultá en recepción." },
        { status: 404 }
      );
    }

    const hoy = inicioDiaAR();
    const usuario = { id: user.id, name: user.name, role: user.role };

    // Modo entrada y salida: si ya estaba adentro, esta marca es la salida (sin más validaciones)
    if (config.modoIngreso === "ENTRADA_SALIDA") {
      const abierta = await prisma.asistencia.findFirst({
        where: { userId: user.id, fecha: { gte: hoy }, salida: null },
        orderBy: { fecha: "desc" },
      });
      if (abierta) {
        const salida = new Date();
        await prisma.asistencia.update({ where: { id: abierta.id }, data: { salida } });
        registrarEvento({ tipo: "kiosco_salida", sesion: { id: user.id, role: user.role }, ruta: "/ingreso", dispositivo: "kiosco" });
        return NextResponse.json({
          success: true,
          tipo: "salida",
          user: usuario,
          entrada: abierta.fecha,
          minutos: Math.max(1, Math.round((salida.getTime() - abierta.fecha.getTime()) / 60000)),
        });
      }
    }

    if (!user.activo) {
      registrarEvento({ tipo: "kiosco_rechazo", sesion: { id: user.id, role: user.role }, ruta: "/ingreso", dispositivo: "kiosco", datos: { motivo: "inactivo" } });
      return NextResponse.json(
        { success: false, motivo: "inactivo", message: `${user.name}, tu cuenta no está habilitada. Acercate a recepción.` },
        { status: 403 }
      );
    }

    const cuota = user.role === "USER" ? estadoCuota(user.pagos) : null;
    if (cuota && (cuota.estado === "vencida" || cuota.estado === "sin_pagos")) {
      registrarEvento({ tipo: "kiosco_rechazo", sesion: { id: user.id, role: user.role }, ruta: "/ingreso", dispositivo: "kiosco", datos: { motivo: cuota.estado } });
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

    // Solo entrada: una marca por día. Entrada y salida: cada entrada es un registro nuevo.
    let yaIngresoHoy = false;
    if (config.modoIngreso === "ENTRADA") {
      yaIngresoHoy = Boolean(await prisma.asistencia.findFirst({ where: { userId: user.id, fecha: { gte: hoy } } }));
    }
    if (!yaIngresoHoy) await prisma.asistencia.create({ data: { userId: user.id } });
    registrarEvento({ tipo: "kiosco_entrada", sesion: { id: user.id, role: user.role }, ruta: "/ingreso", dispositivo: "kiosco", datos: { repetida: yaIngresoHoy } });

    const rutina = user.role === "USER" && config.mostrarRutina ? await rutinaDelDia(user.id) : null;

    // Racha y nivel para festejar en la pantalla (si falla, el ingreso igual queda registrado)
    let motivacion = null;
    if (user.role === "USER") {
      try {
        const m = await motivacionCliente(user.id);
        motivacion = {
          racha: m.racha,
          diasEntrenados: m.diasEntrenados,
          diasEstaSemana: m.diasEstaSemana,
          metaSemanal: m.metaSemanal,
          nivel: m.nivel.nombre,
          numeroNivel: m.nivel.numero,
        };
      } catch (e) {
        console.error(e);
      }
    }

    return NextResponse.json({
      success: true,
      tipo: "entrada",
      modoIngreso: config.modoIngreso,
      user: usuario,
      yaIngresoHoy,
      mostrarRutina: user.role === "USER" && config.mostrarRutina,
      cuota: cuota && config.mostrarCuota ? { estado: cuota.estado, vence: cuota.vence, diasRestantes: cuota.diasRestantes } : null,
      rutina,
      motivacion,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, message: "Error interno del servidor." }, { status: 500 });
  }
}
