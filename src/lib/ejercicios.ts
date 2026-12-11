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

/**
 * Ejercicios con los que arranca el catálogo (después se editan desde el panel).
 * `foto` es el nombre de las imágenes en public/ejercicios (<foto>-0.webp = inicio, <foto>-1.webp = final),
 * tomadas de Free Exercise DB (https://github.com/yuhonas/free-exercise-db), de dominio público.
 */
export const CATALOGO_INICIAL: { nombre: string; grupo: Grupo; foto?: string; descripcion: string }[] = [
  { nombre: "Press de banca", grupo: "pecho", foto: "press-de-banca", descripcion: "Acostado en el banco, escápulas juntas y pies firmes. Bajá la barra controlando hasta el pecho y empujá sin despegar los glúteos." },
  { nombre: "Press inclinado con mancuernas", grupo: "pecho", foto: "press-inclinado-con-mancuernas", descripcion: "Banco a 30-45°. Bajá las mancuernas a los costados del pecho y empujá hacia arriba juntándolas, sin chocarlas." },
  { nombre: "Aperturas", grupo: "pecho", foto: "aperturas", descripcion: "Codos apenas flexionados y fijos. Abrí los brazos en arco hasta sentir el estiramiento del pecho y volvé apretando." },
  { nombre: "Fondos", grupo: "pecho", foto: "fondos", descripcion: "En paralelas, torso inclinado hacia adelante. Bajá hasta que los codos queden a 90° y subí empujando con el pecho." },
  { nombre: "Sentadilla", grupo: "piernas", foto: "sentadilla", descripcion: "Barra sobre los trapecios, pies al ancho de hombros. Bajá con la espalda recta y las rodillas en línea con las puntas, y subí empujando el piso." },
  { nombre: "Prensa", grupo: "piernas", foto: "prensa", descripcion: "Espalda y cadera bien apoyadas. Bajá la plataforma hasta 90° de rodilla y empujá con los talones sin trabar las rodillas arriba." },
  { nombre: "Peso muerto", grupo: "espalda", foto: "peso-muerto", descripcion: "Barra pegada a las piernas, espalda neutra y pecho arriba. Levantá extendiendo cadera y rodillas a la vez, sin redondear la espalda." },
  { nombre: "Peso muerto rumano", grupo: "piernas", foto: "peso-muerto-rumano", descripcion: "Rodillas apenas flexionadas. Llevá la cadera atrás bajando la barra por los muslos hasta sentir los isquios, y volvé apretando glúteos." },
  { nombre: "Estocadas", grupo: "piernas", foto: "estocadas", descripcion: "Paso largo adelante y bajá hasta que ambas rodillas queden a 90°. Torso erguido; volvé empujando con la pierna de adelante." },
  { nombre: "Sillón de cuádriceps", grupo: "piernas", foto: "sillon-de-cuadriceps", descripcion: "Espalda apoyada y rodilla alineada con el eje de la máquina. Extendé las piernas, apretá arriba un segundo y bajá lento." },
  { nombre: "Camilla de isquios", grupo: "piernas", foto: "camilla-de-isquios", descripcion: "Boca abajo, cadera pegada a la camilla. Flexioná las rodillas llevando los talones a los glúteos y bajá controlando." },
  { nombre: "Hip thrust", grupo: "gluteos", foto: "hip-thrust", descripcion: "Espalda alta apoyada en el banco y barra sobre la cadera. Subí la cadera hasta alinear el torso con los muslos y apretá los glúteos." },
  { nombre: "Gemelos de pie", grupo: "piernas", foto: "gemelos-de-pie", descripcion: "Puntas en el escalón, talones en el aire. Subí en puntas de pie lo más alto posible y bajá estirando bien." },
  { nombre: "Dominadas", grupo: "espalda", foto: "dominadas", descripcion: "Colgado con agarre un poco más ancho que los hombros. Subí llevando el pecho a la barra y bajá hasta estirar los brazos." },
  { nombre: "Jalón al pecho", grupo: "espalda", foto: "jalon-al-pecho", descripcion: "Agarre ancho, pecho arriba. Llevá la barra a la parte alta del pecho bajando los codos, sin balancearte, y volvé lento." },
  { nombre: "Remo con barra", grupo: "espalda", foto: "remo-con-barra", descripcion: "Torso inclinado y espalda recta. Llevá la barra al abdomen juntando las escápulas y bajá controlando." },
  { nombre: "Remo con mancuerna", grupo: "espalda", foto: "remo-con-mancuerna", descripcion: "Mano y rodilla apoyadas en el banco. Llevá la mancuerna a la cadera con el codo pegado al cuerpo y bajá estirando." },
  { nombre: "Remo bajo en polea", grupo: "espalda", foto: "remo-bajo-en-polea", descripcion: "Sentado con la espalda recta. Tirá del agarre hacia el abdomen juntando las escápulas, sin echar el torso atrás." },
  { nombre: "Press militar", grupo: "hombros", foto: "press-militar", descripcion: "De pie, abdomen firme. Empujá la barra desde los hombros hasta arriba de la cabeza sin arquear la espalda." },
  { nombre: "Elevaciones laterales", grupo: "hombros", foto: "elevaciones-laterales", descripcion: "Mancuernas a los costados y codos apenas flexionados. Subí los brazos hasta la altura de los hombros y bajá lento." },
  { nombre: "Pájaros", grupo: "hombros", foto: "pajaros", descripcion: "Torso inclinado hacia adelante. Abrí los brazos hacia los costados apretando la parte de atrás del hombro y volvé controlando." },
  { nombre: "Curl de bíceps con barra", grupo: "brazos", foto: "curl-de-biceps-con-barra", descripcion: "Codos pegados al cuerpo. Subí la barra flexionando los codos sin balancear el torso y bajá hasta estirar." },
  { nombre: "Curl martillo", grupo: "brazos", foto: "curl-martillo", descripcion: "Mancuernas con las palmas enfrentadas. Subí flexionando el codo sin girar la muñeca y bajá lento." },
  { nombre: "Tríceps en polea", grupo: "brazos", foto: "triceps-en-polea", descripcion: "Codos pegados a los costados. Empujá la barra hacia abajo hasta estirar los brazos y volvé sin despegar los codos." },
  { nombre: "Press francés", grupo: "brazos", foto: "press-frances", descripcion: "Acostado, barra arriba del pecho. Flexioná solo los codos bajando la barra hacia la frente y volvé a extender." },
  { nombre: "Plancha", grupo: "abdomen", foto: "plancha", descripcion: "Antebrazos y puntas de pie en el piso, cuerpo en línea recta. Apretá abdomen y glúteos y sostené sin que caiga la cadera." },
  { nombre: "Abdominales crunch", grupo: "abdomen", foto: "abdominales-crunch", descripcion: "Acostado con las rodillas flexionadas. Despegá los hombros del piso contrayendo el abdomen, sin tirar del cuello." },
  { nombre: "Elevación de piernas", grupo: "abdomen", foto: "elevacion-de-piernas", descripcion: "Acostado, manos bajo la cadera. Subí las piernas estiradas hasta 90° y bajá lento sin apoyar los talones." },
  { nombre: "Bicicleta fija", grupo: "cardio", foto: "bicicleta-fija", descripcion: "Asiento a la altura de la cadera. Pedaleá a ritmo constante con la espalda recta." },
  { nombre: "Cinta", grupo: "cardio", foto: "cinta", descripcion: "Empezá caminando y subí la velocidad de a poco. Mirá al frente y no te agarres de las barandas." },
  { nombre: "Remo ergómetro", grupo: "cardio", foto: "remo-ergometro", descripcion: "Empujá primero con las piernas, después llevá el torso atrás y por último tirá con los brazos. Volvé en el orden inverso." },
  { nombre: "Burpees", grupo: "cardio", descripcion: "De pie, bajá a cuclillas, llevá los pies atrás a plancha, volvé a cuclillas y saltá con los brazos arriba." },
];

/** Imágenes de inicio y final de un ejercicio del catálogo inicial. */
export const fotosIniciales = (foto?: string) =>
  foto ? { imagen: `/ejercicios/${foto}-0.webp`, imagenFin: `/ejercicios/${foto}-1.webp` } : { imagen: null, imagenFin: null };

// ---------- Biblioteca abierta (Free Exercise DB, dominio público) ----------

export const BIBLIOTECA_JSON = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json";
export const BIBLIOTECA_IMAGENES = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/";

export const MUSCULOS: Record<string, { label: string; grupo: Grupo }> = {
  abdominals: { label: "Abdominales", grupo: "abdomen" },
  abductors: { label: "Abductores", grupo: "piernas" },
  adductors: { label: "Aductores", grupo: "piernas" },
  biceps: { label: "Bíceps", grupo: "brazos" },
  calves: { label: "Gemelos", grupo: "piernas" },
  chest: { label: "Pecho", grupo: "pecho" },
  forearms: { label: "Antebrazos", grupo: "brazos" },
  glutes: { label: "Glúteos", grupo: "gluteos" },
  hamstrings: { label: "Isquiotibiales", grupo: "piernas" },
  lats: { label: "Dorsales", grupo: "espalda" },
  "lower back": { label: "Zona lumbar", grupo: "espalda" },
  "middle back": { label: "Espalda media", grupo: "espalda" },
  neck: { label: "Cuello", grupo: "hombros" },
  quadriceps: { label: "Cuádriceps", grupo: "piernas" },
  shoulders: { label: "Hombros", grupo: "hombros" },
  traps: { label: "Trapecios", grupo: "espalda" },
  triceps: { label: "Tríceps", grupo: "brazos" },
};

export const EQUIPOS: Record<string, string> = {
  "body only": "Peso corporal",
  machine: "Máquina",
  barbell: "Barra",
  dumbbell: "Mancuernas",
  cable: "Polea",
  kettlebells: "Pesa rusa",
  bands: "Bandas",
  "medicine ball": "Pelota medicinal",
  "exercise ball": "Pelota de ejercicio",
  "foam roll": "Rolo",
  "e-z curl bar": "Barra Z",
  other: "Otro",
};

/** Grupo muscular nuestro para un ejercicio de la biblioteca. */
export const grupoDeBiblioteca = (musculo: string | undefined, categoria?: string): Grupo =>
  categoria === "cardio" ? "cardio" : (MUSCULOS[musculo ?? ""]?.grupo ?? "general");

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
