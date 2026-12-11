// src/lib/ejercicios.ts
// Catálogo de ejercicios: grupos musculares, ejercicios iniciales y ayudas para videos.
// Se usa tanto en el servidor como en el navegador.

export const GRUPOS = {
  pecho: "Pecho",
  espalda: "Espalda",
  piernas: "Piernas",
  gluteos: "Glúteos",
  hombros: "Hombros",
  brazos: "Brazos",
  abdomen: "Abdomen",
  cardio: "Cardio",
  general: "General",
} as const;

export type Grupo = keyof typeof GRUPOS;

export const esGrupo = (g: unknown): g is Grupo => typeof g === "string" && g in GRUPOS;

/** Nombre normalizado: minúsculas, sin tildes ni espacios de más. Sirve para enlazar por nombre. */
export function claveEjercicio(nombre: string) {
  return nombre
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Ejercicios con los que arranca el catálogo (después se editan desde el panel). */
export const CATALOGO_INICIAL: { nombre: string; grupo: Grupo }[] = [
  { nombre: "Press de banca", grupo: "pecho" },
  { nombre: "Press inclinado con mancuernas", grupo: "pecho" },
  { nombre: "Aperturas", grupo: "pecho" },
  { nombre: "Fondos", grupo: "pecho" },
  { nombre: "Sentadilla", grupo: "piernas" },
  { nombre: "Prensa", grupo: "piernas" },
  { nombre: "Peso muerto", grupo: "espalda" },
  { nombre: "Peso muerto rumano", grupo: "piernas" },
  { nombre: "Estocadas", grupo: "piernas" },
  { nombre: "Sillón de cuádriceps", grupo: "piernas" },
  { nombre: "Camilla de isquios", grupo: "piernas" },
  { nombre: "Hip thrust", grupo: "gluteos" },
  { nombre: "Gemelos de pie", grupo: "piernas" },
  { nombre: "Dominadas", grupo: "espalda" },
  { nombre: "Jalón al pecho", grupo: "espalda" },
  { nombre: "Remo con barra", grupo: "espalda" },
  { nombre: "Remo con mancuerna", grupo: "espalda" },
  { nombre: "Remo bajo en polea", grupo: "espalda" },
  { nombre: "Press militar", grupo: "hombros" },
  { nombre: "Elevaciones laterales", grupo: "hombros" },
  { nombre: "Pájaros", grupo: "hombros" },
  { nombre: "Curl de bíceps con barra", grupo: "brazos" },
  { nombre: "Curl martillo", grupo: "brazos" },
  { nombre: "Tríceps en polea", grupo: "brazos" },
  { nombre: "Press francés", grupo: "brazos" },
  { nombre: "Plancha", grupo: "abdomen" },
  { nombre: "Abdominales crunch", grupo: "abdomen" },
  { nombre: "Elevación de piernas", grupo: "abdomen" },
  { nombre: "Bicicleta fija", grupo: "cardio" },
  { nombre: "Cinta", grupo: "cardio" },
  { nombre: "Remo ergómetro", grupo: "cardio" },
  { nombre: "Burpees", grupo: "cardio" },
];

/** Devuelve el id de un video de YouTube (watch, youtu.be, shorts o embed), o null. */
export function idYoutube(url: string | null | undefined) {
  if (!url) return null;
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, "");
    if (host === "youtu.be") return u.pathname.slice(1).split("/")[0] || null;
    if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (u.searchParams.get("v")) return u.searchParams.get("v");
      const m = u.pathname.match(/^\/(shorts|embed|live)\/([\w-]+)/);
      if (m) return m[2];
    }
  } catch {
    // no es una URL válida
  }
  return null;
}

/** true si la URL apunta directo a un archivo de video que el navegador puede reproducir. */
export const esArchivoVideo = (url: string | null | undefined) => !!url && /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url);

/** Búsqueda en YouTube para ver la técnica cuando el ejercicio no tiene video propio. */
export const busquedaYoutube = (nombre: string) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(`${nombre} técnica correcta`)}`;
