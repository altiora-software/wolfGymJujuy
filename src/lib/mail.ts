// Cliente de Resend creado recién cuando se usa: así el build y la app
// funcionan aunque todavía no esté cargada RESEND_API_KEY.
import { Resend } from "resend";

export function obtenerResend(): Resend | null {
  const clave = process.env.RESEND_API_KEY;
  return clave ? new Resend(clave) : null;
}

export const MENSAJE_SIN_MAIL = "El envío de emails todavía no está configurado. Consultá en recepción.";
