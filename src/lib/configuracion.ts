// Ajustes de la pantalla de ingreso. Se guardan en una única fila (id = 1);
// si todavía no existe se usan los valores por defecto.
import { z } from "zod";
import prisma from "@/lib/prisma";

export const CONFIG_POR_DEFECTO = {
  modoIngreso: "ENTRADA" as "ENTRADA" | "ENTRADA_SALIDA",
  mostrarCuota: true,
  mostrarRutina: true,
  tituloKiosco: "Bienvenido a Wolf Gym",
  mensajeKiosco: "Tocá el botón y marcá tu DNI para registrar tu ingreso.",
};

export type ConfigIngreso = typeof CONFIG_POR_DEFECTO;

export async function obtenerConfiguracion(): Promise<ConfigIngreso> {
  const fila = await prisma.configuracion.findUnique({ where: { id: 1 } });
  if (!fila) return { ...CONFIG_POR_DEFECTO };
  const { modoIngreso, mostrarCuota, mostrarRutina, tituloKiosco, mensajeKiosco } = fila;
  return { modoIngreso, mostrarCuota, mostrarRutina, tituloKiosco, mensajeKiosco };
}

export const esquemaConfiguracion = z.object({
  modoIngreso: z.enum(["ENTRADA", "ENTRADA_SALIDA"]),
  mostrarCuota: z.boolean(),
  mostrarRutina: z.boolean(),
  tituloKiosco: z.string().trim().min(1, "Poné un título").max(60, "El título es muy largo (máx. 60)"),
  mensajeKiosco: z.string().trim().max(160, "El mensaje es muy largo (máx. 160)"),
});
