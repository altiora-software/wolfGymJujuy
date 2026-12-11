// src/lib/analitica.ts
// Registro de uso de la app (tabla Evento). Nunca rompe la acción principal:
// si la base falla al guardar el evento, solo queda en el log.
import { after } from "next/server";
import prisma from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { obtenerSesion, type Sesion } from "@/lib/auth";

/** Tipos de evento que registra la app (sirven de referencia para las consultas). */
export const TIPOS_EVENTO = {
  vista: "Abrió una pantalla",
  login: "Entró con email y contraseña",
  login_dni: "Entró con su DNI",
  logout: "Cerró sesión",
  kiosco_entrada: "Marcó la entrada en el kiosco",
  kiosco_salida: "Marcó la salida en el kiosco",
  kiosco_rechazo: "El kiosco no lo dejó pasar",
  ejercicio_marcado: "Marcó un ejercicio",
  rutina_propia: "Armó o editó su propia rutina",
  plantilla_usada: "Se cargó una rutina del gym",
  rutina_asignada: "Un entrenador le armó la rutina a un alumno",
  plantilla_asignada: "Se asignó una plantilla a alumnos",
  comprobante_enviado: "Mandó un comprobante de pago",
  comprobante_revisado: "Se revisó un comprobante",
  pago_registrado: "Se registró un pago",
} as const;

export type TipoEvento = keyof typeof TIPOS_EVENTO;

export type DatosEvento = {
  tipo: TipoEvento;
  /** Si no se pasa, se toma la sesión de la cookie (si hay). null = sin usuario. */
  sesion?: Pick<Sesion, "id" | "role"> | null;
  ruta?: string | null;
  visitante?: string | null;
  dispositivo?: string | null;
  instalada?: boolean | null;
  datos?: Prisma.InputJsonValue;
  /** Para sacar el dispositivo del User-Agent */
  req?: Request;
};

/** Celular, tablet o escritorio según el User-Agent. */
export function dispositivoDesdeUA(ua: string | null | undefined): string | null {
  if (!ua) return null;
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua)) return "tablet";
  if (/mobi|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(ua)) return "celular";
  return "escritorio";
}

/** Bots y buscadores: no se cuentan como uso. */
export function esBot(ua: string | null | undefined) {
  return !ua || /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|lighthouse|headless/i.test(ua);
}

async function guardar(d: DatosEvento) {
  try {
    const sesion = d.sesion === undefined ? await obtenerSesion() : d.sesion;
    const ua = d.req?.headers.get("user-agent");
    await prisma.evento.create({
      data: {
        tipo: d.tipo,
        userId: sesion?.id ?? null,
        rol: sesion?.role ?? null,
        ruta: d.ruta ? d.ruta.slice(0, 200) : null,
        visitante: d.visitante ? d.visitante.slice(0, 64) : null,
        dispositivo: d.dispositivo ?? dispositivoDesdeUA(ua),
        instalada: d.instalada ?? null,
        datos: d.datos,
      },
    });
  } catch (e) {
    console.error("[analitica] no se pudo guardar el evento", d.tipo, e);
  }
}

/**
 * Registra un evento sin demorar la respuesta (se guarda después de responder).
 * Usar desde rutas de la API.
 */
export function registrarEvento(d: DatosEvento) {
  try {
    // La sesión (cookies) hay que leerla antes de responder
    if (d.sesion === undefined) {
      const pendiente = obtenerSesion().then((sesion) => guardar({ ...d, sesion }));
      after(() => pendiente);
    } else {
      after(() => guardar(d));
    }
  } catch {
    // Fuera de un request (scripts): se guarda directo
    void guardar(d);
  }
}
