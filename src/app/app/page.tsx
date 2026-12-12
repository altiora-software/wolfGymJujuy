// Punto de entrada de la app instalada: manda a cada uno a su panel (o al login si no entró).
import { redirect } from "next/navigation";
import { obtenerSesion, rutaInicio } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function EntradaApp() {
  const sesion = await obtenerSesion();
  redirect(sesion ? rutaInicio(sesion.role) : "/login");
}
