// Planes, precios y datos para pagar por transferencia (solo servidor).
import { z } from "zod";
import prisma from "@/lib/prisma";

export const esquemaPlan = z.object({
  nombre: z.string().trim().min(1, "Poné un nombre").max(40, "El nombre es muy largo (máx. 40)"),
  precio: z.coerce.number().nonnegative("El precio no puede ser negativo.").max(100_000_000, "El precio es muy alto."),
  duracion: z.coerce.number().int("La duración va en números enteros.").min(1, "La duración tiene que ser de al menos 1.").max(1000),
  unidad: z.enum(["dias", "meses"]),
  descripcion: z.string().trim().max(200, "La descripción es muy larga (máx. 200)").optional().default(""),
  beneficios: z.array(z.string().trim().max(140, "Un beneficio es muy largo (máx. 140)")).max(12, "Máximo 12 beneficios.").default([]),
  destacado: z.boolean().default(false),
  activo: z.boolean().default(true),
});

export const datosPlan = (d: z.infer<typeof esquemaPlan>) => ({
  ...d,
  descripcion: d.descripcion || null,
  beneficios: d.beneficios.filter(Boolean),
});

/** Los planes que tenía la web antes de que se pudieran editar. */
export const PLANES_INICIALES = [
  { nombre: "Pase Libre", precio: 12000, duracion: 1, unidad: "meses", destacado: true, descripcion: "Entrená cuando quieras, sin límites.", beneficios: ["Acceso completo sin restricciones horarias", "Ideal si entrenás todos los días o tenés horarios cambiantes", "Zona de peso libre, máquinas y funcional"] },
  { nombre: "Pase Matutino", precio: 10000, duracion: 1, unidad: "meses", destacado: false, descripcion: "De 6 a 14 hs, para arrancar el día con energía.", beneficios: ["Entrenamientos de 6 a 14 hs", "Mismo equipamiento y beneficios que el pase libre", "Entrenadores disponibles durante la mañana"] },
  { nombre: "Medio Mes", precio: 8500, duracion: 15, unidad: "dias", destacado: false, descripcion: "15 días seguidos para entrenar a tu ritmo.", beneficios: ["Perfecto si estás de paso o querés probar", "Acceso completo sin restricciones de horario"] },
  { nombre: "Semana", precio: 6000, duracion: 7, unidad: "dias", destacado: false, descripcion: "7 días corridos de entrenamiento.", beneficios: ["Ideal para visitas cortas o semanas intensas", "Toda la zona funcional y pesas"] },
  { nombre: "Día", precio: 1000, duracion: 1, unidad: "dias", destacado: false, descripcion: "Un día completo de acceso al gym.", beneficios: ["Si venís de visita o querés probar antes de decidir", "No necesitás inscripción previa"] },
  { nombre: "Medio Año", precio: 60000, duracion: 6, unidad: "meses", destacado: false, descripcion: "6 meses de acceso ilimitado a precio preferencial.", beneficios: ["Asesoramiento y rutinas personalizadas", "Para un compromiso a mediano plazo"] },
  { nombre: "Año", precio: 110000, duracion: 12, unidad: "meses", destacado: false, descripcion: "El mejor precio mensual garantizado.", beneficios: ["Seguimiento mensual y cambios de rutina", "Demostrá que vas en serio con tu evolución"] },
];

export const DATOS_PAGO_POR_DEFECTO = {
  pagoAlias: "",
  pagoCbu: "",
  pagoTitular: "",
  pagoBanco: "",
  pagoCuit: "",
  pagoNota: "Transferí el monto del plan y mandanos el comprobante desde tu cuenta. Lo revisamos y tu cuota se renueva sola.",
  whatsapp: "5493884296102",
};
export type DatosPago = typeof DATOS_PAGO_POR_DEFECTO;

export async function obtenerDatosPago(): Promise<DatosPago> {
  const fila = await prisma.configuracion.findUnique({ where: { id: 1 } });
  if (!fila) return { ...DATOS_PAGO_POR_DEFECTO };
  const { pagoAlias, pagoCbu, pagoTitular, pagoBanco, pagoCuit, pagoNota, whatsapp } = fila;
  return { pagoAlias, pagoCbu, pagoTitular, pagoBanco, pagoCuit, pagoNota, whatsapp };
}

const texto = (max: number, nombre: string) => z.string().trim().max(max, `${nombre} es muy largo (máx. ${max})`);

export const esquemaDatosPago = z.object({
  pagoAlias: texto(40, "El alias"),
  pagoCbu: z
    .string()
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => v === "" || v.length === 22, "El CBU/CVU tiene 22 números."),
  pagoTitular: texto(80, "El titular"),
  pagoBanco: texto(60, "El banco"),
  pagoCuit: z
    .string()
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => v === "" || v.length === 11, "El CUIT/CUIL tiene 11 números."),
  pagoNota: texto(300, "La nota"),
  whatsapp: z
    .string()
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => v === "" || (v.length >= 10 && v.length <= 15), "El WhatsApp va con código de país, ej: 5493884123456."),
});

/** Planes visibles, en el orden que eligió el administrador. */
export function planesActivos() {
  return prisma.plan.findMany({
    where: { activo: true },
    orderBy: [{ orden: "asc" }, { createdAt: "asc" }],
    select: { id: true, nombre: true, precio: true, duracion: true, unidad: true, descripcion: true, beneficios: true, destacado: true },
  });
}

// ---------- Comprobantes ----------

/** Máximo de un comprobante ya convertido a data URL (~3 MB de archivo). Vercel corta los pedidos en 4,5 MB. */
export const MAX_COMPROBANTE = 4_200_000;
export const REGEX_ARCHIVO = /^data:(image\/(?:jpeg|png|webp)|application\/pdf);base64,([A-Za-z0-9+/=]+)$/;

/** Sirve un archivo guardado como data URL. */
export function respuestaArchivo(dataUrl: string | null | undefined, nombre = "comprobante") {
  const m = dataUrl?.match(REGEX_ARCHIVO);
  if (!m) return new Response("Sin archivo", { status: 404 });
  const ext = m[1] === "application/pdf" ? "pdf" : m[1].split("/")[1];
  return new Response(Buffer.from(m[2], "base64"), {
    headers: {
      "Content-Type": m[1],
      "Content-Disposition": `inline; filename="${nombre}.${ext}"`,
      "Cache-Control": "private, max-age=3600",
    },
  });
}
