"use client";
// Progreso de entrenamiento: semanas entrenadas, racha y evolución del peso por ejercicio.
// Lo ven el cliente (Mi progreso) y su entrenador o el admin (desde la lista de alumnos).

import { useMemo, useState } from "react";
import { CalendarCheck, Flame, Search, TrendingDown, TrendingUp, Trophy } from "lucide-react";
import { Card, StatCard, Vacio, claseInput, cx } from "./ui";
import { claveEjercicio } from "@/lib/ejercicios";
import { DIAS_SEMANA, fechaAInput, formatoFecha } from "@/lib/membresia";

export type DatosProgreso = {
  hoy: { clave: string; hecho: boolean; peso: number | null; reps: number | null }[];
  diasEntrenados: string[];
  semanas: { inicio: string; dias: number }[];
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

const MS_DIA = 24 * 60 * 60 * 1000;
const kg = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1)} kg`;

export default function ProgresoVista({ datos, propio = true }: { datos: DatosProgreso; propio?: boolean }) {
  const [busqueda, setBusqueda] = useState("");
  const meta = datos.diasPlanificados || 3;
  const pct = Math.min(100, Math.round((datos.estaSemana / meta) * 100));
  const entrenados = useMemo(() => new Set(datos.diasEntrenados), [datos.diasEntrenados]);
  const hoyIso = fechaAInput(new Date());

  const q = claveEjercicio(busqueda);
  const ejercicios = datos.ejercicios.filter((e) => !q || e.clave.includes(q));

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-white/5 bg-neutral-900/80 p-5">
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
        <StatCard etiqueta="Días entrenados" valor={datos.diasEntrenados.length} detalle="En las últimas 12 semanas" icono={CalendarCheck} tono="verde" />
        <StatCard etiqueta="Ejercicios completados" valor={datos.ejerciciosHechos} detalle="Desde que empezaste a registrar" icono={Trophy} tono="amarillo" />
      </div>

      <Card titulo="Últimas 12 semanas">
        {/* Calendario: una columna por semana, una fila por día (lunes arriba) */}
        <div className="overflow-x-auto">
          <div className="flex min-w-max gap-3">
            <div className="flex flex-col gap-1 text-[10px] leading-none text-neutral-500">
              <span className="mb-0.5 h-4" />
              {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                <span key={d} className="flex h-4 items-center sm:h-5">
                  {DIAS_SEMANA[d].slice(0, 3)}
                </span>
              ))}
            </div>
            {datos.semanas.map((s) => {
              const inicio = new Date(s.inicio).getTime();
              return (
                <div key={s.inicio} className="flex flex-col items-center">
                  <span className="mb-1.5 flex h-4 items-end text-[10px] leading-none tabular-nums text-neutral-500">{new Date(inicio + 12 * 3600 * 1000).getUTCDate()}</span>
                  <div className="flex flex-col gap-1">
                    {Array.from({ length: 7 }, (_, i) => {
                      const iso = fechaAInput(new Date(inicio + i * MS_DIA + 12 * 3600 * 1000));
                      const si = entrenados.has(iso);
                      const futuro = iso > hoyIso;
                      return (
                        <span
                          key={i}
                          title={`${formatoFecha(iso + "T12:00:00-03:00")}${si ? " · entrenó" : ""}`}
                          className={cx(
                            "h-4 w-4 rounded sm:h-5 sm:w-5",
                            si ? "bg-red-500 shadow-[0_0_8px] shadow-red-500/40" : futuro ? "bg-transparent ring-1 ring-white/5" : "bg-white/[0.06]",
                            iso === hoyIso && "ring-2 ring-white/60"
                          )}
                        />
                      );
                    })}
                  </div>
                  <span className="mt-1.5 text-[10px] font-semibold tabular-nums text-neutral-400">{s.dias || ""}</span>
                </div>
              );
            })}
          </div>
        </div>
        <p className="mt-3 text-xs text-neutral-500">Cada cuadradito rojo es un día con ejercicios marcados como hechos. Abajo, los días de cada semana.</p>
      </Card>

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
