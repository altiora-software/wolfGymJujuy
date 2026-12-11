"use client";
// Progreso de entrenamiento: semanas entrenadas, racha y evolución del peso por ejercicio.
// Lo ven el cliente (Mi progreso) y su entrenador o el admin (desde la lista de alumnos).

import { useMemo, useState } from "react";
import { CalendarCheck, ChevronLeft, ChevronRight, Flame, Search, TrendingDown, TrendingUp, Trophy } from "lucide-react";
import { Card, StatCard, Vacio, claseInput, cx } from "./ui";
import { claveEjercicio } from "@/lib/ejercicios";
import { formatoFecha } from "@/lib/membresia";

export type DatosProgreso = {
  hoy: { clave: string; estado: "pendiente" | "en_curso" | "pausado" | "terminado"; seriesHechas: number | null; peso: number | null; reps: number | null }[];
  /** Hoy y el primer día con datos, como AAAA-MM-DD (hora argentina) */
  hoyIso: string;
  desde: string;
  /** Por día: ejercicios terminados y a medias */
  dias: Record<string, { terminados: number; aMedias: number }>;
  racha: number;
  estaSemana: number;
  diasPlanificados: number;
  ejerciciosHechos: number;
  ejercicios: {
    clave: string;
    nombre: string;
    puntos: { fecha: string; peso: number; reps: number | null }[];
    primero: number;
    ultimo: number;
    maximo: number;
    ultimaVez: string;
  }[];
};

const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const CABECERA = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const kg = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1)} kg`;

export default function ProgresoVista({ datos, propio = true }: { datos: DatosProgreso; propio?: boolean }) {
  const [busqueda, setBusqueda] = useState("");
  const meta = datos.diasPlanificados || 3;
  const pct = Math.min(100, Math.round((datos.estaSemana / meta) * 100));
  const mesActual = datos.hoyIso.slice(0, 7);
  const diasMes = useMemo(() => Object.keys(datos.dias).filter((iso) => iso.startsWith(mesActual)).length, [datos.dias, mesActual]);

  const q = claveEjercicio(busqueda);
  const ejercicios = datos.ejercicios.filter((e) => !q || e.clave.includes(q));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <div className="col-span-2 rounded-2xl border border-white/5 bg-neutral-900/80 p-4 sm:p-5 xl:col-span-1">
          <p className="text-xs font-medium uppercase tracking-wider text-neutral-400">Esta semana</p>
          <p className="mt-2 text-3xl font-bold text-white">
            {datos.estaSemana}
            <span className="text-lg font-medium text-neutral-500"> / {meta} {meta === 1 ? "día" : "días"}</span>
          </p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/5">
            <div className="h-full rounded-full bg-gradient-to-r from-red-600 to-red-400 transition-all duration-700" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-2 text-xs text-neutral-500">
            {pct >= 100 ? "¡Semana completa!" : datos.diasPlanificados ? "Según los días de tu rutina" : "Meta sugerida: 3 días"}
          </p>
        </div>
        <StatCard etiqueta="Racha" valor={datos.racha} detalle={datos.racha === 1 ? "Semana entrenando" : "Semanas seguidas entrenando"} icono={Flame} tono="rojo" />
        <StatCard etiqueta="Días entrenados" valor={diasMes} detalle={`En ${MESES[Number(mesActual.slice(5)) - 1].toLowerCase()}`} icono={CalendarCheck} tono="verde" />
        <div className="col-span-2 xl:col-span-1">
          <StatCard etiqueta="Ejercicios completados" valor={datos.ejerciciosHechos} detalle="Desde que empezaste a registrar" icono={Trophy} tono="amarillo" />
        </div>
      </div>

      <CalendarioMes dias={datos.dias} hoyIso={datos.hoyIso} desde={datos.desde} />

      <Card
        titulo="Evolución del peso"
        accion={
          datos.ejercicios.length > 6 && (
            <div className="relative w-48">
              <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-500" />
              <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar ejercicio" className={cx(claseInput, "py-1.5 pl-8 text-xs")} />
            </div>
          )
        }
      >
        {datos.ejercicios.length === 0 ? (
          <Vacio
            titulo="Todavía no hay pesos registrados"
            descripcion={
              propio
                ? "En “Mi entrenamiento”, tocá un ejercicio de hoy y anotá con cuánto peso lo hiciste. Acá vas a ver cómo vas subiendo."
                : "Cuando el alumno anote los pesos de sus ejercicios, acá se ve su evolución."
            }
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {ejercicios.map((e) => {
              const delta = e.ultimo - e.primero;
              return (
                <div key={e.clave} className="rounded-xl border border-white/5 bg-white/[0.03] p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="min-w-0 truncate font-semibold text-white">{e.nombre}</p>
                    {e.puntos.length > 1 && delta !== 0 && (
                      <span className={cx("inline-flex shrink-0 items-center gap-1 text-xs font-semibold", delta > 0 ? "text-emerald-400" : "text-amber-400")}>
                        {delta > 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                        {delta > 0 ? "+" : ""}
                        {kg(delta)}
                      </span>
                    )}
                  </div>
                  <Sparkline valores={e.puntos.map((p) => p.peso)} />
                  <div className="mt-2 flex justify-between text-xs text-neutral-500">
                    <span>
                      Actual <span className="font-semibold text-neutral-200">{kg(e.ultimo)}</span>
                    </span>
                    <span>Máx. {kg(e.maximo)}</span>
                    <span>{formatoFecha(e.ultimaVez)}</span>
                  </div>
                </div>
              );
            })}
            {ejercicios.length === 0 && <p className="text-sm text-neutral-500">No hay ejercicios con ese nombre.</p>}
          </div>
        )}
      </Card>
    </div>
  );
}

/** Línea simple con la evolución del peso (el último punto resaltado). */
function Sparkline({ valores }: { valores: number[] }) {
  const w = 240;
  const h = 56;
  const pad = 6;
  if (valores.length === 1) {
    return (
      <div className="mt-3 flex h-14 items-center text-xs text-neutral-500">Un solo registro: seguí anotando para ver la curva.</div>
    );
  }
  const min = Math.min(...valores);
  const max = Math.max(...valores);
  const rango = max - min || 1;
  const pts = valores.map((v, i) => [pad + (i * (w - pad * 2)) / (valores.length - 1), h - pad - ((v - min) / rango) * (h - pad * 2)] as const);
  const linea = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${linea} L${pts[pts.length - 1][0].toFixed(1)},${h} L${pts[0][0].toFixed(1)},${h} Z`;
  const [ux, uy] = pts[pts.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="mt-3 h-14 w-full" preserveAspectRatio="none" role="img" aria-label={`Peso de ${min} a ${max} kg`}>
      <defs>
        <linearGradient id="relleno-progreso" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgb(239 68 68)" stopOpacity="0.35" />
          <stop offset="100%" stopColor="rgb(239 68 68)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#relleno-progreso)" />
      <path d={linea} fill="none" stroke="rgb(248 113 113)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      <circle cx={ux} cy={uy} r="3.5" fill="white" />
    </svg>
  );
}

/** Calendario real del mes (lunes a domingo), con el número de cada día y cómo entrenó. Se puede ir a meses anteriores. */
function CalendarioMes({ dias, hoyIso, desde }: { dias: DatosProgreso["dias"]; hoyIso: string; desde: string }) {
  const [anioHoy, mesHoy] = hoyIso.split("-").map(Number);
  const [anioMin, mesMin] = desde.split("-").map(Number);
  const [vista, setVista] = useState({ anio: anioHoy, mes: mesHoy });
  const { anio, mes } = vista;

  const esPrimero = anio === anioMin && mes === mesMin;
  const esActual = anio === anioHoy && mes === mesHoy;
  const mover = (delta: number) => {
    const d = new Date(Date.UTC(anio, mes - 1 + delta, 1));
    setVista({ anio: d.getUTCFullYear(), mes: d.getUTCMonth() + 1 });
  };

  const cantidad = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
  // Columna del día 1: lunes = 0 ... domingo = 6
  const offset = (new Date(Date.UTC(anio, mes - 1, 1)).getUTCDay() + 6) % 7;
  const pad = (n: number) => String(n).padStart(2, "0");
  const celdas = [...Array.from({ length: offset }, () => null), ...Array.from({ length: cantidad }, (_, i) => i + 1)];

  const delMes = Object.entries(dias).filter(([iso]) => iso.startsWith(`${anio}-${pad(mes)}`));
  const entrenados = delMes.length;
  const terminados = delMes.reduce((n, [, d]) => n + d.terminados, 0);
  const completos = delMes.filter(([, d]) => d.terminados > 0 && d.aMedias === 0).length;

  return (
    <Card
      titulo={`${MESES[mes - 1]} ${anio}`}
      accion={
        <div className="flex items-center gap-1">
          <button onClick={() => mover(-1)} disabled={esPrimero} aria-label="Mes anterior" className="rounded-lg p-1.5 text-neutral-400 hover:bg-white/5 hover:text-white disabled:opacity-30">
            <ChevronLeft size={18} />
          </button>
          {!esActual && (
            <button onClick={() => setVista({ anio: anioHoy, mes: mesHoy })} className="rounded-lg px-2 py-1 text-xs font-medium text-red-400 hover:bg-white/5">
              Hoy
            </button>
          )}
          <button onClick={() => mover(1)} disabled={esActual} aria-label="Mes siguiente" className="rounded-lg p-1.5 text-neutral-400 hover:bg-white/5 hover:text-white disabled:opacity-30">
            <ChevronRight size={18} />
          </button>
        </div>
      }
    >
      <div className="mx-auto max-w-md">
        <div className="mb-1.5 grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium uppercase tracking-wide text-neutral-500">
          {CABECERA.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {celdas.map((dia, i) => {
            if (dia == null) return <span key={`v${i}`} />;
            const iso = `${anio}-${pad(mes)}-${pad(dia)}`;
            const d = dias[iso];
            const futuro = iso > hoyIso;
            const completo = d && d.terminados > 0 && d.aMedias === 0;
            const parcial = d && !completo;
            return (
              <div
                key={iso}
                title={
                  d
                    ? `${formatoFecha(`${iso}T12:00:00-03:00`)}: ${d.terminados} terminado${d.terminados === 1 ? "" : "s"}${d.aMedias ? `, ${d.aMedias} a medias` : ""}`
                    : formatoFecha(`${iso}T12:00:00-03:00`)
                }
                className={cx(
                  "relative flex aspect-square flex-col items-center justify-center rounded-lg text-sm font-semibold tabular-nums transition",
                  completo && "bg-red-600 text-white shadow-[0_0_10px] shadow-red-600/40",
                  parcial && "bg-amber-500/20 text-amber-200 ring-1 ring-inset ring-amber-500/50",
                  !d && !futuro && "bg-white/[0.05] text-neutral-400",
                  !d && futuro && "text-neutral-700 ring-1 ring-inset ring-white/5",
                  iso === hoyIso && "outline outline-2 outline-offset-2 outline-white/70"
                )}
              >
                {dia}
                {d && <span className="absolute bottom-0.5 text-[9px] font-medium opacity-80">{d.terminados + d.aMedias}</span>}
              </div>
            );
          })}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-neutral-400">
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-red-600" /> Terminó lo que hizo
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-amber-500/20 ring-1 ring-inset ring-amber-500/50" /> Quedó algo a medias
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-white/[0.05]" /> Sin entrenar
          </span>
        </div>
        <p className="mt-3 text-center text-sm text-neutral-300">
          {entrenados
            ? `${entrenados} ${entrenados === 1 ? "día entrenado" : "días entrenados"} · ${completos} ${completos === 1 ? "completo" : "completos"} · ${terminados} ${terminados === 1 ? "ejercicio terminado" : "ejercicios terminados"}`
            : esActual
            ? "Todavía no hay entrenamientos este mes."
            : "Sin entrenamientos en este mes."}
        </p>
        <p className="mt-1 text-center text-[11px] text-neutral-500">El número chico de cada día es la cantidad de ejercicios que trabajó.</p>
      </div>
    </Card>
  );
}
