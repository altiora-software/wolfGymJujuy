// src/lib/membresia.ts
// Cálculos de estado de cuota y utilidades de fecha compartidas entre servidor y cliente.

export const DIAS_SEMANA = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
// Orden para mostrar la semana empezando el lunes
export const ORDEN_SEMANA = [1, 2, 3, 4, 5, 6, 0];

/** Días antes del vencimiento en los que avisamos que la cuota está por vencer. */
export const DIAS_AVISO = 7;

export type EstadoCuota = "al_dia" | "por_vencer" | "vencida" | "sin_pagos";

type PagoLike = { finMembresia: Date | string };

const MS_DIA = 1000 * 60 * 60 * 24;

// El gimnasio está en Jujuy (UTC-3, sin horario de verano). El servidor puede correr en UTC,
// así que todo cálculo de "hoy" o "día de la semana" se hace con esta zona.
export const ZONA_HORARIA = "America/Argentina/Jujuy";
const OFFSET_AR_MS = -3 * 60 * 60 * 1000;

/** Número de día (contado desde 1970) en hora argentina. */
function numeroDia(d: Date) {
  return Math.floor((d.getTime() + OFFSET_AR_MS) / MS_DIA);
}

/** Día de la semana (0 = domingo) en hora argentina. */
export function diaSemanaAR(d = new Date()) {
  return new Date(d.getTime() + OFFSET_AR_MS).getUTCDay();
}

/** Instante en que empieza el día de hoy (00:00 en Argentina). */
export function inicioDiaAR(d = new Date()) {
  return new Date(numeroDia(d) * MS_DIA - OFFSET_AR_MS);
}

/** Instante en que empieza el mes actual en Argentina. */
export function inicioMesAR(d = new Date()) {
  const local = new Date(d.getTime() + OFFSET_AR_MS);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1) - OFFSET_AR_MS);
}

/** Convierte "AAAA-MM-DD" (input type=date) a un Date a media mañana en Argentina. */
export function fechaDesdeInput(valor: string) {
  return new Date(`${valor}T12:00:00-03:00`);
}

/** Convierte un Date a "AAAA-MM-DD" en hora argentina (para inputs type=date). */
export function fechaAInput(d: Date | string) {
  const local = new Date(new Date(d).getTime() + OFFSET_AR_MS);
  return local.toISOString().slice(0, 10);
}

export function ultimoVencimiento(pagos: PagoLike[]): Date | null {
  if (!pagos.length) return null;
  return pagos
    .map((p) => new Date(p.finMembresia))
    .reduce((max, d) => (d > max ? d : max));
}

export function estadoCuota(pagos: PagoLike[], hoy = new Date()) {
  const vence = ultimoVencimiento(pagos);
  if (!vence) return { estado: "sin_pagos" as EstadoCuota, vence: null, diasRestantes: null };
  const diasRestantes = numeroDia(vence) - numeroDia(hoy);
  let estado: EstadoCuota = "al_dia";
  if (diasRestantes < 0) estado = "vencida";
  else if (diasRestantes <= DIAS_AVISO) estado = "por_vencer";
  return { estado, vence, diasRestantes };
}

export const ETIQUETA_CUOTA: Record<EstadoCuota, string> = {
  al_dia: "Al día",
  por_vencer: "Por vencer",
  vencida: "Vencida",
  sin_pagos: "Sin pagos",
};

export function formatoFecha(d: Date | string | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("es-AR", { timeZone: ZONA_HORARIA, day: "2-digit", month: "2-digit", year: "numeric" });
}

export function formatoHora(d: Date | string) {
  return new Date(d).toLocaleTimeString("es-AR", { timeZone: ZONA_HORARIA, hour: "2-digit", minute: "2-digit" });
}

export function formatoPesos(n: number | null | undefined) {
  if (n == null) return "—";
  return n.toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
}

/** Suma un mes a una fecha (para calcular el fin de la membresía por defecto). */
export function sumarMeses(d: Date, meses = 1) {
  const c = new Date(d);
  c.setMonth(c.getMonth() + meses);
  return c;
}

export function textoVencimiento(diasRestantes: number | null) {
  if (diasRestantes == null) return "No tenés pagos registrados.";
  if (diasRestantes < 0) return `Tu cuota venció hace ${-diasRestantes} ${-diasRestantes === 1 ? "día" : "días"}.`;
  if (diasRestantes === 0) return "Tu cuota vence hoy.";
  if (diasRestantes === 1) return "Tu cuota vence mañana.";
  return `Tu cuota vence en ${diasRestantes} días.`;
}

// ---------- Planes ----------

export type UnidadPlan = "dias" | "meses";
export type DuracionPlan = { duracion: number; unidad: string };

/** Fin de la membresía según la duración del plan (en días o en meses). */
export function finSegunPlan(inicio: Date, plan: DuracionPlan | null | undefined) {
  if (!plan) return sumarMeses(inicio, 1);
  if (plan.unidad === "dias") return new Date(inicio.getTime() + plan.duracion * MS_DIA);
  return sumarMeses(inicio, plan.duracion);
}

/** "1 mes", "15 días", "6 meses", "1 año"... */
export function textoDuracion(plan: DuracionPlan) {
  const n = plan.duracion;
  if (plan.unidad === "dias") {
    if (n === 1) return "1 día";
    if (n === 7) return "1 semana";
    return `${n} días`;
  }
  if (n === 12) return "1 año";
  return n === 1 ? "1 mes" : `${n} meses`;
}

/** Desde cuándo arranca una cuota nueva: si la actual sigue vigente, cuando termina; si no, hoy. */
export function inicioSugerido(pagos: PagoLike[], hoy = new Date()) {
  const { vence, diasRestantes } = estadoCuota(pagos, hoy);
  return vence && diasRestantes != null && diasRestantes >= 0 ? new Date(vence) : hoy;
}
