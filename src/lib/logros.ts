// Racha, nivel y logros del cliente: lo que lo motiva a seguir viniendo.
// Son cálculos puros (sin base de datos) para poder usarlos en el servidor y probarlos fácil.
// Los datos salen de src/lib/motivacion.ts.

const MS_DIA = 24 * 60 * 60 * 1000;

/** Lo que se junta de la base para calcular todo. Las fechas son "AAAA-MM-DD" en hora argentina. */
export type Estadisticas = {
  hoyIso: string;
  /** Días distintos en que vino al gym (kiosco) o marcó ejercicios, ordenados */
  diasEntrenados: string[];
  ejerciciosTerminados: number;
  /** Veces que superó su mejor peso en un ejercicio */
  records: number;
  /** Ingresos antes de las 8 y desde las 21 */
  madrugadas: number;
  noches: number;
  mesesSocio: number;
  /** Días por semana de su rutina (o 3 si no tiene) */
  metaSemanal: number;
};

export type Grupo = "constancia" | "racha" | "semanas" | "fuerza" | "estilo" | "manada";
export type Tier = "bronce" | "plata" | "oro" | "diamante";

export type Logro = {
  id: string;
  titulo: string;
  descripcion: string;
  grupo: Grupo;
  icono: string;
  tier: Tier;
  meta: number;
  valor: number;
  conseguido: boolean;
};

export type Nivel = { numero: number; nombre: string; desde: number; hasta: number | null };

export type Motivacion = {
  hoyIso: string;
  racha: number;
  mejorRacha: number;
  /** Si ya entrenó esta semana (la racha está a salvo) */
  rachaASalvo: boolean;
  metaSemanal: number;
  /** De lunes a domingo: si entrenó ese día */
  semana: boolean[];
  /** Índice (0 = lunes) del día de hoy */
  hoySemana: number;
  diasEstaSemana: number;
  semanasPerfectas: number;
  diasEntrenados: number;
  diasEsteMes: number;
  mejorMes: number;
  diasSinVenir: number | null;
  ejerciciosTerminados: number;
  records: number;
  xp: number;
  nivel: Nivel;
  siguienteNivel: Nivel | null;
  logros: Logro[];
  conseguidos: number;
  proximos: Logro[];
  /** Últimas 18 semanas (de lunes a domingo), para el mapa de calor */
  calor: { iso: string; entreno: boolean; futuro: boolean }[][];
  frase: string;
};

// ---------- Niveles (temática de lobos) ----------

export const NIVELES: { nombre: string; desde: number }[] = [
  { nombre: "Cachorro", desde: 0 },
  { nombre: "Lobezno", desde: 600 },
  { nombre: "Lobo joven", desde: 1800 },
  { nombre: "Lobo cazador", desde: 4000 },
  { nombre: "Lobo gris", desde: 8000 },
  { nombre: "Lobo alfa", desde: 14000 },
  { nombre: "Líder de la manada", desde: 22000 },
  { nombre: "Leyenda Wolf", desde: 34000 },
];

/** Puntos que suma cada cosa (se muestran en la pantalla de logros). */
export const PUNTOS = { dia: 100, ejercicio: 10, record: 50, semanaPerfecta: 150 };

// ---------- Logros ----------

type Definicion = { id: string; titulo: string; descripcion: string; icono: string; meta: number };
const TIERS: Tier[] = ["bronce", "plata", "oro", "diamante"];

/** Cada grupo va de más fácil a más difícil; el tier sale de la posición. */
const DEFINICIONES: { grupo: Grupo; valor: (s: Calculado) => number; items: Definicion[] }[] = [
  {
    grupo: "constancia",
    valor: (s) => s.diasEntrenados,
    items: [
      { id: "dias-1", titulo: "Primer paso", descripcion: "Entrená tu primer día", icono: "Footprints", meta: 1 },
      { id: "dias-10", titulo: "En marcha", descripcion: "10 días entrenados", icono: "Zap", meta: 10 },
      { id: "dias-25", titulo: "Hábito formado", descripcion: "25 días entrenados", icono: "Repeat", meta: 25 },
      { id: "dias-50", titulo: "Medio centenar", descripcion: "50 días entrenados", icono: "Medal", meta: 50 },
      { id: "dias-100", titulo: "Club de los 100", descripcion: "100 días entrenados", icono: "Trophy", meta: 100 },
      { id: "dias-200", titulo: "Imparable", descripcion: "200 días entrenados", icono: "Rocket", meta: 200 },
      { id: "dias-365", titulo: "Un año de hierro", descripcion: "365 días entrenados", icono: "Crown", meta: 365 },
    ],
  },
  {
    grupo: "racha",
    valor: (s) => s.mejorRacha,
    items: [
      { id: "racha-2", titulo: "Encendido", descripcion: "2 semanas seguidas entrenando", icono: "Flame", meta: 2 },
      { id: "racha-4", titulo: "Un mes sin fallar", descripcion: "4 semanas seguidas", icono: "Flame", meta: 4 },
      { id: "racha-8", titulo: "Fuego constante", descripcion: "8 semanas seguidas", icono: "Flame", meta: 8 },
      { id: "racha-12", titulo: "Tres meses on fire", descripcion: "12 semanas seguidas", icono: "Flame", meta: 12 },
      { id: "racha-26", titulo: "Medio año imparable", descripcion: "26 semanas seguidas", icono: "Flame", meta: 26 },
      { id: "racha-52", titulo: "Llama eterna", descripcion: "52 semanas seguidas", icono: "Flame", meta: 52 },
    ],
  },
  {
    grupo: "semanas",
    valor: (s) => s.semanasPerfectas,
    items: [
      { id: "perfecta-1", titulo: "Semana perfecta", descripcion: "Cumplí tu meta de días en una semana", icono: "Target", meta: 1 },
      { id: "perfecta-5", titulo: "Disciplina", descripcion: "5 semanas perfectas", icono: "Target", meta: 5 },
      { id: "perfecta-15", titulo: "Reloj suizo", descripcion: "15 semanas perfectas", icono: "Target", meta: 15 },
      { id: "perfecta-40", titulo: "Máquina", descripcion: "40 semanas perfectas", icono: "Target", meta: 40 },
    ],
  },
  {
    grupo: "fuerza",
    valor: (s) => s.ejerciciosTerminados,
    items: [
      { id: "ejercicios-50", titulo: "Calentando motores", descripcion: "50 ejercicios terminados", icono: "Dumbbell", meta: 50 },
      { id: "ejercicios-250", titulo: "Trabajador incansable", descripcion: "250 ejercicios terminados", icono: "Dumbbell", meta: 250 },
      { id: "ejercicios-1000", titulo: "Mil batallas", descripcion: "1000 ejercicios terminados", icono: "Dumbbell", meta: 1000 },
    ],
  },
  {
    grupo: "fuerza",
    valor: (s) => s.records,
    items: [
      { id: "records-1", titulo: "Nuevo récord", descripcion: "Superá tu mejor peso en un ejercicio", icono: "TrendingUp", meta: 1 },
      { id: "records-10", titulo: "Cada vez más fuerte", descripcion: "10 récords personales", icono: "TrendingUp", meta: 10 },
      { id: "records-30", titulo: "Bestia", descripcion: "30 récords personales", icono: "TrendingUp", meta: 30 },
    ],
  },
  {
    grupo: "estilo",
    valor: (s) => s.mejorMes,
    items: [
      { id: "mes-12", titulo: "Mes fuerte", descripcion: "12 días entrenados en un mismo mes", icono: "CalendarCheck", meta: 12 },
      { id: "mes-20", titulo: "Mes de bestia", descripcion: "20 días entrenados en un mismo mes", icono: "CalendarCheck", meta: 20 },
    ],
  },
  {
    grupo: "estilo",
    valor: (s) => s.madrugadas,
    items: [{ id: "madrugador", titulo: "Madrugador", descripcion: "5 ingresos antes de las 8 de la mañana", icono: "Sunrise", meta: 5 }],
  },
  {
    grupo: "estilo",
    valor: (s) => s.noches,
    items: [{ id: "nocturno", titulo: "Lobo nocturno", descripcion: "5 ingresos desde las 21 h", icono: "MoonStar", meta: 5 }],
  },
  {
    grupo: "estilo",
    valor: (s) => s.findes,
    items: [{ id: "finde", titulo: "Guerrero de finde", descripcion: "Entrená 5 sábados o domingos", icono: "Swords", meta: 5 }],
  },
  {
    grupo: "manada",
    valor: (s) => s.mesesSocio,
    items: [
      { id: "socio-1", titulo: "Parte de la manada", descripcion: "1 mes en Wolf Gym", icono: "PawPrint", meta: 1 },
      { id: "socio-3", titulo: "Lobo de la casa", descripcion: "3 meses en Wolf Gym", icono: "PawPrint", meta: 3 },
      { id: "socio-6", titulo: "Veterano", descripcion: "6 meses en Wolf Gym", icono: "Shield", meta: 6 },
      { id: "socio-12", titulo: "Aniversario lobo", descripcion: "1 año en Wolf Gym", icono: "Gem", meta: 12 },
    ],
  },
];

export const NOMBRE_GRUPO: Record<Grupo, string> = {
  constancia: "Constancia",
  racha: "Rachas",
  semanas: "Semanas perfectas",
  fuerza: "Fuerza",
  estilo: "Estilo",
  manada: "La manada",
};

const FRASES = [
  "El único entrenamiento malo es el que no hiciste.",
  "No hace falta ser extremo, hace falta ser constante.",
  "Hoy es un buen día para ganarle a tu versión de ayer.",
  "La disciplina te lleva a donde la motivación no llega.",
  "Cada repetición cuenta. Cada día suma.",
  "No pares cuando estés cansado, pará cuando termines.",
  "Tu cuerpo puede más de lo que tu cabeza cree.",
  "Los resultados llegan a los que no aflojan.",
  "Un lobo no se compara con nadie: se supera a sí mismo.",
  "Paso a paso, semana a semana. Así se construye.",
  "Lo difícil hoy es tu calentamiento de mañana.",
  "La manada te espera. ¡Vamos!",
];

// ---------- Cálculo ----------

const aDia = (iso: string) => Math.floor(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / MS_DIA);
const aIso = (dia: number) => new Date(dia * MS_DIA).toISOString().slice(0, 10);
/** Número de día del lunes de esa semana (1970-01-01 fue jueves). */
const lunes = (dia: number) => dia - ((dia + 3) % 7);

type Calculado = Omit<Estadisticas, "diasEntrenados"> & {
  diasEntrenados: number;
  mejorRacha: number;
  semanasPerfectas: number;
  mejorMes: number;
  findes: number;
};

export function calcularMotivacion(s: Estadisticas): Motivacion {
  const hoy = aDia(s.hoyIso);
  const semanaActual = lunes(hoy);
  const dias = [...new Set(s.diasEntrenados)].map(aDia).filter((d) => d <= hoy).sort((a, b) => a - b);
  const set = new Set(dias);

  // Días entrenados por semana
  const porSemana = new Map<number, number>();
  for (const d of dias) porSemana.set(lunes(d), (porSemana.get(lunes(d)) ?? 0) + 1);

  // Racha actual: semanas seguidas con al menos un día. La semana en curso no la corta si todavía no vino.
  let racha = 0;
  for (let w = porSemana.has(semanaActual) ? semanaActual : semanaActual - 7; porSemana.has(w); w -= 7) racha++;

  // Mejor racha de la historia
  let mejorRacha = 0;
  let actual = 0;
  let anterior = -Infinity;
  for (const w of [...porSemana.keys()].sort((a, b) => a - b)) {
    actual = w - anterior === 7 ? actual + 1 : 1;
    mejorRacha = Math.max(mejorRacha, actual);
    anterior = w;
  }

  const meta = Math.max(1, Math.min(7, s.metaSemanal || 3));
  const semanasPerfectas = [...porSemana.values()].filter((n) => n >= meta).length;

  const porMes = new Map<string, number>();
  for (const d of dias) {
    const m = aIso(d).slice(0, 7);
    porMes.set(m, (porMes.get(m) ?? 0) + 1);
  }
  const mejorMes = Math.max(0, ...porMes.values());
  const findes = dias.filter((d) => [5, 6].includes((d + 3) % 7)).length; // 5 = sábado, 6 = domingo (0 = lunes)

  const calc: Calculado = { ...s, diasEntrenados: dias.length, mejorRacha, semanasPerfectas, mejorMes, findes };

  // Puntos y nivel
  const xp =
    dias.length * PUNTOS.dia + s.ejerciciosTerminados * PUNTOS.ejercicio + s.records * PUNTOS.record + semanasPerfectas * PUNTOS.semanaPerfecta;
  const idx = NIVELES.reduce((acc, n, i) => (xp >= n.desde ? i : acc), 0);
  const nivelEn = (i: number): Nivel => ({ numero: i + 1, nombre: NIVELES[i].nombre, desde: NIVELES[i].desde, hasta: NIVELES[i + 1]?.desde ?? null });

  // Logros
  const logros: Logro[] = DEFINICIONES.flatMap(({ grupo, valor, items }) => {
    const v = valor(calc);
    return items.map((d, i) => ({
      ...d,
      grupo,
      tier: TIERS[Math.min(TIERS.length - 1, Math.floor((i * TIERS.length) / items.length))],
      valor: Math.min(v, d.meta),
      conseguido: v >= d.meta,
    }));
  });
  // Lo que tiene más cerca: el primero sin conseguir de cada serie, ordenados por cuánto le falta
  const vistos = new Set<string>();
  const proximos = logros
    .filter((l) => !l.conseguido)
    .filter((l) => {
      const serie = l.id.split("-")[0];
      if (vistos.has(serie)) return false;
      vistos.add(serie);
      return true;
    })
    .sort((a, b) => b.valor / b.meta - a.valor / a.meta)
    .slice(0, 3);

  // Mapa de calor: 18 semanas hasta la actual
  const calor = Array.from({ length: 18 }, (_, i) => {
    const w = semanaActual - (17 - i) * 7;
    return Array.from({ length: 7 }, (_, j) => ({ iso: aIso(w + j), entreno: set.has(w + j), futuro: w + j > hoy }));
  });

  const ultimo = dias[dias.length - 1];
  const mesActual = s.hoyIso.slice(0, 7);

  return {
    hoyIso: s.hoyIso,
    racha,
    mejorRacha,
    rachaASalvo: porSemana.has(semanaActual),
    metaSemanal: meta,
    semana: Array.from({ length: 7 }, (_, j) => set.has(semanaActual + j)),
    hoySemana: hoy - semanaActual,
    diasEstaSemana: porSemana.get(semanaActual) ?? 0,
    semanasPerfectas,
    diasEntrenados: dias.length,
    diasEsteMes: porMes.get(mesActual) ?? 0,
    mejorMes,
    diasSinVenir: ultimo == null ? null : hoy - ultimo,
    ejerciciosTerminados: s.ejerciciosTerminados,
    records: s.records,
    xp,
    nivel: nivelEn(idx),
    siguienteNivel: idx + 1 < NIVELES.length ? nivelEn(idx + 1) : null,
    logros,
    conseguidos: logros.filter((l) => l.conseguido).length,
    proximos,
    calor,
    frase: FRASES[hoy % FRASES.length],
  };
}

/** Cuántas veces se superó el mejor peso de cada ejercicio (la primera vez no cuenta). */
export function contarRecords(registros: { clave: string; peso: number }[]) {
  const mejor = new Map<string, number>();
  let records = 0;
  for (const r of registros) {
    const m = mejor.get(r.clave);
    if (m != null && r.peso > m) records++;
    if (m == null || r.peso > m) mejor.set(r.clave, r.peso);
  }
  return records;
}
