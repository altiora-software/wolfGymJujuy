"use client";
// Mis logros: nivel de lobo, racha, mapa de calor y todas las medallas (conseguidas y por conseguir).

import { CalendarCheck, Dumbbell, Flame, Target, TrendingUp } from "lucide-react";
import { Card, Cargando, MensajeError, PageHeader, StatCard, cx } from "@/app/components/panel/ui";
import { useApi } from "@/app/components/panel/useApi";
import { BarraNivel, ESTILO_TIER, FestejoLogros, MapaCalor, Medalla, textoRacha, useLogrosNuevos } from "@/app/components/panel/Motivacion";
import { NIVELES, NOMBRE_GRUPO, PUNTOS, type Grupo, type Motivacion } from "@/lib/logros";

export default function MisLogros() {
  const { data: m, cargando, error } = useApi<Motivacion>("/api/user/logros");
  const { nuevos, cerrar } = useLogrosNuevos(m);

  if (cargando && !m) return <Cargando />;
  if (error || !m) return <MensajeError>{error}</MensajeError>;

  const grupos = Object.keys(NOMBRE_GRUPO) as Grupo[];

  return (
    <>
      <PageHeader titulo="Mis logros" descripcion="Cada día que venís suma. Subí de nivel, cuidá tu racha y desbloqueá medallas." />
      <FestejoLogros nuevos={nuevos} onCerrar={cerrar} />

      <section className="animate-aparecer relative mb-4 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-neutral-900 via-neutral-900 to-red-950/60 p-4 sm:mb-6 sm:p-6">
        <div className="animate-brillo pointer-events-none absolute -top-24 right-0 h-64 w-64 rounded-full bg-red-600/20 blur-3xl" />
        <div className="relative grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-center">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-400">Tu nivel</p>
            <div className="mt-3">
              <BarraNivel m={m} />
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {NIVELES.map((n, i) => (
                <span
                  key={n.nombre}
                  className={cx(
                    "rounded-full px-2.5 py-1 text-[11px] font-semibold",
                    i + 1 === m.nivel.numero ? "bg-red-600 text-white" : i + 1 < m.nivel.numero ? "bg-red-600/15 text-red-300" : "bg-white/5 text-neutral-500"
                  )}
                >
                  {n.nombre}
                </span>
              ))}
            </div>
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-400">Últimas 18 semanas</p>
            <div className="mt-3">
              <MapaCalor m={m} />
            </div>
            <p className="mt-2 text-xs text-neutral-400">{textoRacha(m)}</p>
          </div>
        </div>
      </section>

      <div className="mb-4 grid grid-cols-2 gap-3 sm:mb-6 sm:grid-cols-3 sm:gap-4 xl:grid-cols-5">
        <StatCard etiqueta="Racha" valor={m.racha} detalle={`Mejor: ${m.mejorRacha} ${m.mejorRacha === 1 ? "semana" : "semanas"}`} icono={Flame} tono="rojo" />
        <StatCard etiqueta="Días entrenados" valor={m.diasEntrenados} detalle={`${m.diasEsteMes} este mes`} icono={CalendarCheck} tono="verde" />
        <StatCard etiqueta="Semanas perfectas" valor={m.semanasPerfectas} detalle={`Meta: ${m.metaSemanal} días`} icono={Target} tono="amarillo" />
        <StatCard etiqueta="Ejercicios" valor={m.ejerciciosTerminados} detalle="Terminados en total" icono={Dumbbell} tono="azul" />
        <div className="col-span-2 sm:col-span-1">
          <StatCard etiqueta="Récords" valor={m.records} detalle="Veces que superaste tu peso" icono={TrendingUp} tono="gris" />
        </div>
      </div>

      {m.proximos.length > 0 && (
        <Card titulo="Estás cerca de..." className="mb-4 sm:mb-6">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {m.proximos.map((l) => (
              <div key={l.id} className="flex items-center gap-3 rounded-2xl bg-white/[0.03] p-3 ring-1 ring-white/5">
                <Medalla logro={l} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-white">{l.titulo}</p>
                  <p className="text-xs text-neutral-500">{l.descripcion}</p>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/5">
                    <div className="h-full rounded-full bg-gradient-to-r from-red-600 to-amber-400" style={{ width: `${Math.round((l.valor / l.meta) * 100)}%` }} />
                  </div>
                  <p className="mt-1 text-[11px] tabular-nums text-neutral-400">
                    {l.valor} / {l.meta}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card titulo={`Medallas · ${m.conseguidos} de ${m.logros.length}`} className="mb-4 sm:mb-6">
        <div className="space-y-6">
          {grupos.map((g) => {
            const delGrupo = m.logros.filter((l) => l.grupo === g);
            return (
              <div key={g}>
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-neutral-500">{NOMBRE_GRUPO[g]}</p>
                <div className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-4 sm:gap-4 md:grid-cols-6 xl:grid-cols-7">
                  {delGrupo.map((l) => (
                    <div key={l.id} className="flex flex-col items-center text-center" title={l.descripcion}>
                      <Medalla logro={l} />
                      <p className={cx("mt-2 text-xs font-semibold leading-tight", l.conseguido ? "text-white" : "text-neutral-500")}>{l.titulo}</p>
                      <p className={cx("mt-0.5 text-[10px]", l.conseguido ? ESTILO_TIER[l.tier].texto : "text-neutral-600")}>
                        {l.conseguido ? ESTILO_TIER[l.tier].nombre : `${l.valor}/${l.meta}`}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card titulo="Cómo sumar puntos">
        <ul className="grid grid-cols-1 gap-2 text-sm text-neutral-300 sm:grid-cols-2">
          <li>🔥 Cada día que venís al gym: <b className="text-white">+{PUNTOS.dia}</b></li>
          <li>💪 Cada ejercicio que terminás: <b className="text-white">+{PUNTOS.ejercicio}</b></li>
          <li>📈 Cada récord de peso: <b className="text-white">+{PUNTOS.record}</b></li>
          <li>🎯 Cada semana perfecta ({m.metaSemanal} días): <b className="text-white">+{PUNTOS.semanaPerfecta}</b></li>
        </ul>
        <p className="mt-3 text-xs text-neutral-500">La racha cuenta semanas seguidas en las que viniste al menos un día. Marcá tus ejercicios en “Mi entrenamiento” para sumar más.</p>
      </Card>
    </>
  );
}
