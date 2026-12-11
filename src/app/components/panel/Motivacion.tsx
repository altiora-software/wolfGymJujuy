"use client";
// Piezas visuales de la racha, el nivel y los logros del cliente.
// Las usan "Mi entrenamiento" (tarjeta principal) y "Mis logros".

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  ChevronRight,
  Crown,
  Dumbbell,
  Flame,
  Footprints,
  Gem,
  Lock,
  Medal,
  MoonStar,
  PawPrint,
  Repeat,
  Rocket,
  Shield,
  Sparkles,
  Sunrise,
  Swords,
  Target,
  TrendingUp,
  Trophy,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Modal, cx } from "./ui";
import type { Logro, Motivacion, Tier } from "@/lib/logros";

const ICONOS: Record<string, LucideIcon> = {
  CalendarCheck,
  Crown,
  Dumbbell,
  Flame,
  Footprints,
  Gem,
  Medal,
  MoonStar,
  PawPrint,
  Repeat,
  Rocket,
  Shield,
  Sunrise,
  Swords,
  Target,
  TrendingUp,
  Trophy,
  Zap,
};

export const ESTILO_TIER: Record<Tier, { fondo: string; anillo: string; texto: string; nombre: string }> = {
  bronce: { fondo: "from-amber-700 to-orange-500", anillo: "ring-orange-400/40", texto: "text-orange-300", nombre: "Bronce" },
  plata: { fondo: "from-slate-400 to-slate-200", anillo: "ring-slate-200/40", texto: "text-slate-200", nombre: "Plata" },
  oro: { fondo: "from-amber-500 to-yellow-300", anillo: "ring-yellow-300/50", texto: "text-yellow-300", nombre: "Oro" },
  diamante: { fondo: "from-cyan-400 via-sky-300 to-fuchsia-400", anillo: "ring-cyan-300/50", texto: "text-cyan-200", nombre: "Diamante" },
};

export const DIAS_CORTOS = ["L", "M", "M", "J", "V", "S", "D"];

/** Medalla redonda de un logro: a color si lo consiguió, gris con candado si no. */
export function Medalla({ logro, tamano = "md" }: { logro: Logro; tamano?: "sm" | "md" | "lg" }) {
  const Icono = ICONOS[logro.icono] ?? Trophy;
  const t = ESTILO_TIER[logro.tier];
  const medida = { sm: "h-11 w-11", md: "h-16 w-16", lg: "h-24 w-24" }[tamano];
  const icono = { sm: 20, md: 28, lg: 44 }[tamano];
  return (
    <div
      className={cx(
        "relative flex shrink-0 items-center justify-center rounded-full",
        medida,
        logro.conseguido ? `bg-gradient-to-br ${t.fondo} shadow-lg shadow-black/40 ring-4 ${t.anillo}` : "bg-white/[0.04] ring-1 ring-white/10"
      )}
    >
      <Icono size={icono} className={logro.conseguido ? "text-neutral-950 drop-shadow" : "text-neutral-600"} strokeWidth={2.2} />
      {!logro.conseguido && (
        <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-neutral-800 ring-2 ring-neutral-900">
          <Lock size={10} className="text-neutral-400" />
        </span>
      )}
      {logro.conseguido && <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"><span className="animate-destello absolute inset-y-0 left-0 w-1/3 bg-white/40 blur-sm" /></span>}
    </div>
  );
}

/** Anillo con lo que lleva de la meta semanal. */
export function AnilloSemana({ hechos, meta, tamano = 112 }: { hechos: number; meta: number; tamano?: number }) {
  const r = tamano / 2 - 9;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, hechos / meta);
  const completo = hechos >= meta;
  return (
    <div className="relative" style={{ width: tamano, height: tamano }}>
      <svg width={tamano} height={tamano} className="-rotate-90">
        <circle cx={tamano / 2} cy={tamano / 2} r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={10} />
        <circle
          cx={tamano / 2}
          cy={tamano / 2}
          r={r}
          fill="none"
          stroke={completo ? "url(#anillo-ok)" : "url(#anillo)"}
          strokeWidth={10}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          className="transition-[stroke-dashoffset] duration-1000 ease-out"
        />
        <defs>
          <linearGradient id="anillo" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#dc2626" />
            <stop offset="100%" stopColor="#fb923c" />
          </linearGradient>
          <linearGradient id="anillo-ok" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#a3e635" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-extrabold tabular-nums text-white">
          {hechos}
          <span className="text-base font-semibold text-neutral-500">/{meta}</span>
        </span>
        <span className="text-[10px] font-semibold uppercase tracking-widest text-neutral-400">días</span>
      </div>
    </div>
  );
}

/** Barra de puntos hacia el próximo nivel. */
export function BarraNivel({ m, compacta }: { m: Motivacion; compacta?: boolean }) {
  const hasta = m.siguienteNivel?.desde;
  const pct = hasta ? Math.round(((m.xp - m.nivel.desde) / (hasta - m.nivel.desde)) * 100) : 100;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <p className={cx("font-bold text-white", compacta ? "text-base" : "text-xl")}>
          <span className="mr-1.5 rounded-md bg-red-600 px-1.5 py-0.5 text-xs font-extrabold">Nv {m.nivel.numero}</span>
          {m.nivel.nombre}
        </p>
        <p className="text-xs tabular-nums text-neutral-400">{m.xp.toLocaleString("es-AR")} pts</p>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/5">
        <div
          className="relative h-full overflow-hidden rounded-full bg-gradient-to-r from-red-600 via-orange-500 to-amber-400 transition-all duration-1000"
          style={{ width: `${Math.max(4, pct)}%` }}
        >
          <span className="animate-destello absolute inset-y-0 left-0 w-1/3 bg-white/30 blur-sm" />
        </div>
      </div>
      <p className="mt-1.5 text-xs text-neutral-500">
        {m.siguienteNivel
          ? `Te faltan ${(m.siguienteNivel.desde - m.xp).toLocaleString("es-AR")} pts para ${m.siguienteNivel.nombre}`
          : "¡Llegaste al nivel máximo! Sos una leyenda."}
      </p>
    </div>
  );
}

/** Texto que acompaña la racha según cómo viene. */
export function textoRacha(m: Motivacion, nombre?: string) {
  if (m.diasSinVenir == null) return "Entrená esta semana y arrancá tu primera racha.";
  if (m.diasSinVenir >= 10) return `¡Te extrañamos${nombre ? `, ${nombre}` : ""}! Hace ${m.diasSinVenir} días que no venís. Volvé hoy y arrancá una racha nueva.`;
  if (m.diasEstaSemana >= m.metaSemanal) return "¡Semana perfecta! Cumpliste tu meta. Todo lo que sumes ahora es extra.";
  if (m.rachaASalvo) {
    const faltan = m.metaSemanal - m.diasEstaSemana;
    return `Racha a salvo esta semana. Te ${faltan === 1 ? "falta 1 día" : `faltan ${faltan} días`} para la semana perfecta.`;
  }
  if (m.racha > 0) return `Entrená esta semana para no perder tu racha de ${m.racha} ${m.racha === 1 ? "semana" : "semanas"}.`;
  return "Entrená esta semana y arrancá una racha nueva.";
}

/** Tarjeta grande de "Mi entrenamiento": racha, semana, nivel y el próximo logro. */
export function TarjetaRacha({ m, nombre }: { m: Motivacion; nombre: string }) {
  const enRiesgo = !m.rachaASalvo && m.racha > 0;
  const proximo = m.proximos[0];
  const ultimos = m.logros.filter((l) => l.conseguido).slice(-4).reverse();

  return (
    <section className="animate-aparecer relative mb-4 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-neutral-900 via-neutral-900 to-red-950/60 p-4 shadow-2xl shadow-black/40 sm:mb-6 sm:p-6">
      <div className="animate-brillo pointer-events-none absolute -top-24 left-1/4 h-64 w-64 rounded-full bg-red-600/20 blur-3xl" />
      <div className="relative grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 2xl:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)] 2xl:items-center">
        {/* Racha */}
        <div className="flex min-w-0 items-center gap-4">
          <div className={cx("relative flex h-20 w-20 shrink-0 sm:h-24 sm:w-24 items-center justify-center rounded-3xl", m.racha ? "bg-gradient-to-br from-orange-500 to-red-600 shadow-lg shadow-red-600/40" : "bg-white/5 ring-1 ring-white/10", enRiesgo && "animate-latido")}>
            <Flame size={48} className={cx(m.racha ? "text-amber-100" : "text-neutral-600", m.rachaASalvo && "animate-flotar")} fill={m.racha ? "currentColor" : "none"} strokeWidth={1.5} />
            {m.racha > 0 && (
              <span className="absolute -bottom-2 -right-2 flex h-9 min-w-9 items-center justify-center rounded-full bg-white px-2 text-lg font-black tabular-nums text-red-600 shadow-lg">
                {m.racha}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-400">Racha</p>
            <p className="text-[28px] font-black leading-tight text-white sm:text-3xl">
              {m.racha} {m.racha === 1 ? "semana" : "semanas"}
            </p>
            <p className="text-xs text-neutral-400">Mejor racha: {m.mejorRacha} · {m.diasEntrenados} días entrenados</p>
          </div>
        </div>

        {/* Semana */}
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <AnilloSemana hechos={m.diasEstaSemana} meta={m.metaSemanal} tamano={96} />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-400">Esta semana</p>
            <div className="mt-2 flex gap-1 2xl:gap-1.5">
              {m.semana.map((hecho, i) => (
                <div key={i} className="flex flex-col items-center gap-1">
                  <span
                    className={cx(
                      "flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold transition 2xl:h-7 2xl:w-7 2xl:text-[11px]",
                      hecho ? "animate-pop bg-gradient-to-br from-orange-500 to-red-600 text-white shadow shadow-red-600/40" : i === m.hoySemana ? "text-white ring-2 ring-red-500/70" : i > m.hoySemana ? "bg-white/[0.03] text-neutral-600" : "bg-white/5 text-neutral-500"
                    )}
                    style={hecho ? { animationDelay: `${i * 60}ms` } : undefined}
                  >
                    {hecho ? <Flame size={13} fill="currentColor" /> : DIAS_CORTOS[i]}
                  </span>
                </div>
              ))}
            </div>
            <p className={cx("mt-2 text-xs leading-snug", enRiesgo ? "font-semibold text-amber-300" : "text-neutral-400")}>{textoRacha(m, nombre)}</p>
          </div>
        </div>

        {/* Nivel y próximo logro */}
        <div className="min-w-0 space-y-4 sm:col-span-2 sm:grid sm:grid-cols-2 sm:items-center sm:gap-5 sm:space-y-0 2xl:col-span-1 2xl:block 2xl:space-y-4">
          <BarraNivel m={m} compacta />
          {proximo && (
            <Link href="/dashboard/user/logros" className="group flex items-center gap-3 rounded-2xl bg-white/[0.04] p-3 ring-1 ring-white/5 transition hover:bg-white/[0.07]">
              <Medalla logro={proximo} tamano="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">Próximo: {proximo.titulo}</p>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/5">
                  <div className="h-full rounded-full bg-gradient-to-r from-red-600 to-amber-400" style={{ width: `${Math.round((proximo.valor / proximo.meta) * 100)}%` }} />
                </div>
                <p className="mt-1 text-[11px] text-neutral-500">
                  {proximo.valor} de {proximo.meta} · {proximo.descripcion}
                </p>
              </div>
              <ChevronRight size={16} className="text-neutral-500 transition group-hover:translate-x-0.5" />
            </Link>
          )}
        </div>
      </div>

      <div className="relative mt-4 flex flex-col gap-3 border-t border-white/5 pt-4 sm:mt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2 text-sm italic text-neutral-300">
          <Sparkles size={15} className="shrink-0 text-amber-400" /> “{m.frase}”
        </p>
        <Link href="/dashboard/user/logros" className="flex shrink-0 items-center gap-2 self-start sm:self-auto">
          <span className="flex -space-x-2">
            {ultimos.map((l) => (
              <Medalla key={l.id} logro={l} tamano="sm" />
            ))}
          </span>
          <span className="text-xs font-semibold text-red-400 hover:underline">
            {m.conseguidos} / {m.logros.length} logros
          </span>
        </Link>
      </div>
    </section>
  );
}

/** Mapa de calor de las últimas semanas (como el de GitHub). Se estira al ancho disponible. */
export function MapaCalor({ m }: { m: Motivacion }) {
  return (
    <div className="grid gap-[3px] sm:gap-1" style={{ gridTemplateColumns: `auto repeat(${m.calor.length}, minmax(0, 1fr))` }}>
      {DIAS_CORTOS.map((d, fila) => (
        <div key={fila} className="contents">
          <span className="flex items-center pr-1 text-[9px] leading-none text-neutral-600">{fila % 2 === 0 ? d : ""}</span>
          {m.calor.map((semana) => {
            const dia = semana[fila];
            return (
              <span
                key={dia.iso}
                title={dia.iso.split("-").reverse().join("/")}
                className={cx(
                  "aspect-square max-h-6 rounded-[3px] sm:rounded-[4px]",
                  dia.futuro ? "ring-1 ring-inset ring-white/[0.04]" : dia.entreno ? "bg-gradient-to-br from-orange-500 to-red-600" : "bg-white/[0.06]",
                  dia.iso === m.hoyIso && "ring-2 ring-white/70"
                )}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

// ---------- Festejo de logros nuevos ----------

const CLAVE_VISTOS = "wolfgym-logros-vistos";

/** Logros conseguidos que todavía no le mostramos (se guardan en el navegador). */
export function useLogrosNuevos(m: Motivacion | null | undefined) {
  const [cerrados, setCerrados] = useState(0);
  const nuevos = useMemo(() => {
    if (!m || typeof window === "undefined") return [];
    let vistos: string[] = [];
    try {
      vistos = JSON.parse(localStorage.getItem(CLAVE_VISTOS) ?? "[]");
    } catch {}
    return m.logros.filter((l) => l.conseguido && !vistos.includes(l.id));
    // `cerrados` fuerza a volver a leer lo visto después de cerrar el festejo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m, cerrados]);
  const cerrar = () => {
    if (m) {
      let vistos: string[] = [];
      try {
        vistos = JSON.parse(localStorage.getItem(CLAVE_VISTOS) ?? "[]");
      } catch {}
      localStorage.setItem(CLAVE_VISTOS, JSON.stringify([...new Set([...vistos, ...m.logros.filter((l) => l.conseguido).map((l) => l.id)])]));
    }
    setCerrados((n) => n + 1);
  };
  return { nuevos, cerrar };
}

/** Número "al azar" pero fijo para cada pieza (así el render es puro). */
const azar = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** Lluvia de papelitos de colores. Se dibuja con divs y CSS, sin librerías. */
export function Confeti({ cantidad = 90 }: { cantidad?: number }) {
  const piezas = useMemo(
    () =>
      Array.from({ length: cantidad }, (_, i) => ({
        izquierda: azar(i, 1) * 100,
        demora: azar(i, 2) * 0.8,
        duracion: 2.4 + azar(i, 3) * 1.8,
        color: ["#ef4444", "#f97316", "#facc15", "#22c55e", "#38bdf8", "#e879f9", "#ffffff"][i % 7],
        ancho: 6 + azar(i, 4) * 6,
        giro: azar(i, 5) * 360,
        deriva: (azar(i, 6) - 0.5) * 160,
      })),
    [cantidad]
  );
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">
      {piezas.map((p, i) => (
        <span
          key={i}
          className="animate-confeti absolute -top-4 block rounded-[2px]"
          style={
            {
              left: `${p.izquierda}%`,
              width: p.ancho,
              height: p.ancho * 0.45,
              background: p.color,
              animationDelay: `${p.demora}s`,
              animationDuration: `${p.duracion}s`,
              "--giro": `${p.giro}deg`,
              "--deriva": `${p.deriva}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

/** Modal que festeja los logros que consiguió desde la última vez que entró. */
export function FestejoLogros({ nuevos, onCerrar }: { nuevos: Logro[]; onCerrar: () => void }) {
  if (!nuevos.length) return null;
  const principal = nuevos[nuevos.length - 1];
  const t = ESTILO_TIER[principal.tier];
  return (
    <>
      <Confeti />
      <Modal abierto onCerrar={onCerrar} ancho="max-w-sm" titulo={nuevos.length === 1 ? "¡Nuevo logro!" : `¡Desbloqueaste ${nuevos.length} logros!`}>
        <div className="flex flex-col items-center text-center">
          <div className="animate-pop">
            <Medalla logro={principal} tamano="lg" />
          </div>
          <p className={cx("mt-4 text-xs font-bold uppercase tracking-[0.25em]", t.texto)}>{t.nombre}</p>
          <p className="mt-1 text-2xl font-black text-white">{principal.titulo}</p>
          <p className="mt-1 text-sm text-neutral-400">{principal.descripcion}</p>
          {nuevos.length > 1 && (
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {nuevos.slice(0, -1).slice(-8).map((l) => (
                <div key={l.id} title={l.titulo}>
                  <Medalla logro={l} tamano="sm" />
                </div>
              ))}
            </div>
          )}
          <button onClick={onCerrar} className="mt-6 w-full rounded-xl bg-red-600 py-3 text-sm font-bold text-white transition hover:bg-red-500">
            ¡Vamos por más!
          </button>
        </div>
      </Modal>
    </>
  );
}
