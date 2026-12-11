"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { CalendarCheck, CalendarClock, Flame, LayoutTemplate, Moon, PartyPopper, PencilLine, Plus, TrendingUp } from "lucide-react";
import { BadgeCuota, Card, Cargando, MensajeError, PageHeader, StatCard, cx } from "@/app/components/panel/ui";
import { enviar, useApi } from "@/app/components/panel/useApi";
import VistaRutinaDia, { type EjercicioVista, type RegistroHoy } from "@/app/components/panel/VistaRutinaDia";
import type { DatosProgreso } from "@/app/components/panel/ProgresoVista";
import { Confeti, FestejoLogros, TarjetaRacha, useLogrosNuevos } from "@/app/components/panel/Motivacion";
import type { Motivacion } from "@/lib/logros";
import { claveEjercicio } from "@/lib/ejercicios";
import { DIAS_SEMANA, ORDEN_SEMANA, fechaAInput, formatoFecha, formatoPesos, textoVencimiento, type EstadoCuota } from "@/lib/membresia";

type Datos = {
  user: {
    name: string;
    dni: string | null;
    entrenador: { name: string } | null;
    pagos: { id: string; fechaPago: string; inicioMembresia: string; finMembresia: string; monto: number | null }[];
    asistencias: { fecha: string }[];
  };
  cuota: { estado: EstadoCuota; vence: string | null; diasRestantes: number | null };
  rutina: {
    nombre: string;
    objetivo: string | null;
    propia: boolean;
    entrenador: { name: string } | null;
    dias: { diaSemana: number; titulo: string | null; ejercicios: EjercicioVista[] }[];
  } | null;
  hoy: number;
};

export default function PanelCliente() {
  const { data, cargando, error } = useApi<Datos>("/api/user/me");
  const [diaVisto, setDiaVisto] = useState<number | null>(null);
  const progreso = useApi<DatosProgreso>("/api/user/progreso");
  const [errorProgreso, setErrorProgreso] = useState<string | null>(null);
  const motivacion = useApi<Motivacion>("/api/user/logros");
  const { nuevos, cerrar } = useLogrosNuevos(motivacion.data);

  // Lo marcado hoy, por nombre normalizado del ejercicio
  const registros = useMemo(
    () =>
      Object.fromEntries(
        (progreso.data?.hoy ?? []).map((r) => [r.clave, { estado: r.estado, seriesHechas: r.seriesHechas, peso: r.peso, reps: r.reps }])
      ) as Record<string, RegistroHoy>,
    [progreso.data]
  );
  const ultimoPeso = useMemo(() => Object.fromEntries((progreso.data?.ejercicios ?? []).map((e) => [e.clave, e.ultimo])), [progreso.data]);

  const registrar = async (nombre: string, r: RegistroHoy) => {
    const clave = claveEjercicio(nombre);
    setErrorProgreso(null);
    // Se actualiza al instante y después se confirma con el servidor
    progreso.setData((d) => d && { ...d, hoy: [...d.hoy.filter((x) => x.clave !== clave), { clave, ...r }] });
    try {
      await enviar("/api/user/progreso", "PUT", { nombre, ...r });
    } catch (e) {
      setErrorProgreso((e as Error).message);
    }
    progreso.recargar();
    motivacion.recargar();
  };

  if (cargando && !data) return <Cargando />;
  if (error || !data) return <MensajeError>{error}</MensajeError>;

  const { user, cuota, rutina, hoy } = data;
  const dia = diaVisto ?? hoy;
  const delDia = rutina?.dias.find((d) => d.diaSemana === dia);
  const mesActual = fechaAInput(new Date()).slice(0, 7);
  // Días distintos con ingreso este mes
  const ingresosMes = new Set(user.asistencias.map((a) => fechaAInput(a.fecha)).filter((d) => d.startsWith(mesActual))).size;

  return (
    <>
      <PageHeader titulo={`¡Hola, ${user.name.split(" ")[0]}!`} descripcion="Tu racha, tu rutina y tu cuota en un solo lugar." />

      {motivacion.data && <TarjetaRacha m={motivacion.data} nombre={user.name.split(" ")[0]} />}
      <FestejoLogros nuevos={nuevos} onCerrar={cerrar} />

      {cuota.estado !== "al_dia" && (
        <div
          className={cx(
            "mb-4 flex flex-wrap items-center gap-3 rounded-2xl border p-4 text-sm sm:mb-6",
            cuota.estado === "por_vencer" ? "border-amber-500/30 bg-amber-500/10 text-amber-200" : "border-red-500/30 bg-red-500/10 text-red-200"
          )}
        >
          <CalendarClock size={20} className="shrink-0" />
          <span className="min-w-[12rem] flex-1">{textoVencimiento(cuota.diasRestantes)} Podés renovarla en recepción o por transferencia.</span>
          <Link href="/dashboard/user/pagar" className="shrink-0 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20">
            Pagar ahora
          </Link>
        </div>
      )}

      <div className="mb-4 grid grid-cols-2 gap-3 sm:mb-6 sm:grid-cols-3 sm:gap-4">
        <div className="col-span-2 sm:col-span-1">
        <StatCard
          etiqueta="Mi cuota"
          valor={<BadgeCuota estado={cuota.estado} diasRestantes={cuota.diasRestantes} />}
          detalle={cuota.vence ? `Vence el ${formatoFecha(cuota.vence)}` : "Sin pagos registrados"}
          icono={CalendarClock}
          tono={cuota.estado === "al_dia" ? "verde" : cuota.estado === "por_vencer" ? "amarillo" : "rojo"}
        />
        </div>
        <Link href="/dashboard/user/progreso" className="block transition hover:-translate-y-0.5">
          <StatCard
            etiqueta="Este mes"
            valor={`${motivacion.data?.diasEsteMes ?? ingresosMes} ${(motivacion.data?.diasEsteMes ?? ingresosMes) === 1 ? "día" : "días"}`}
            detalle={motivacion.data ? `${motivacion.data.ejerciciosTerminados} ejercicios terminados` : "Ver mi progreso"}
            icono={Flame}
            tono="rojo"
          />
        </Link>
        <StatCard
          etiqueta="Último ingreso"
          valor={<span className="text-lg sm:text-xl">{user.asistencias[0] ? formatoFecha(user.asistencias[0].fecha) : "—"}</span>}
          detalle={user.entrenador ? `Entrenador: ${user.entrenador.name}` : undefined}
          icono={CalendarCheck}
          tono="azul"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
        <Card
          className="lg:col-span-2"
          titulo={rutina ? rutina.nombre : "Mi rutina"}
          accion={
            rutina && (
              <Link
                href="/dashboard/user/rutina"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 px-3 py-1.5 text-xs font-semibold text-neutral-200 ring-1 ring-white/10 transition hover:bg-white/10"
              >
                <PencilLine size={14} /> Editar
              </Link>
            )
          }
        >
          {!rutina ? (
            <div className="rounded-xl border border-dashed border-white/10 p-6 text-center">
              <p className="text-sm text-neutral-300">Todavía no tenés una rutina armada.</p>
              <p className="mx-auto mt-1 max-w-sm text-xs text-neutral-500">
                Elegí una de las rutinas que armaron los entrenadores, armala vos con los ejercicios del catálogo o pedísela a un entrenador.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Link
                  href="/dashboard/user/plantillas"
                  className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500"
                >
                  <LayoutTemplate size={16} /> Ver rutinas del gym
                </Link>
                <Link
                  href="/dashboard/user/rutina"
                  className="inline-flex items-center gap-2 rounded-xl bg-white/5 px-4 py-2.5 text-sm font-semibold text-neutral-200 ring-1 ring-white/10 transition hover:bg-white/10"
                >
                  <Plus size={16} /> Armar la mía
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-5 grid grid-cols-7 gap-1.5">
                {ORDEN_SEMANA.map((d) => {
                  const tiene = rutina.dias.some((x) => x.diaSemana === d);
                  return (
                    <button
                      key={d}
                      onClick={() => setDiaVisto(d)}
                      className={cx(
                        "relative rounded-xl py-2 text-xs font-semibold ring-1 transition",
                        dia === d ? "bg-red-600 text-white ring-red-600" : tiene ? "text-neutral-200 ring-white/10 hover:bg-white/5" : "text-neutral-600 ring-white/5"
                      )}
                    >
                      {DIAS_SEMANA[d].slice(0, 3)}
                      {d === hoy && <span className="absolute -top-1 right-1 h-2 w-2 rounded-full bg-emerald-400" title="Hoy" />}
                    </button>
                  );
                })}
              </div>
              <p className="mb-3 text-sm text-neutral-400">
                {dia === hoy ? "Hoy" : DIAS_SEMANA[dia]}
                {delDia?.titulo ? ` · ${delDia.titulo}` : ""}
              </p>
              {delDia && dia === hoy && (
                <ProgresoHoy
                  hechos={delDia.ejercicios.filter((e) => registros[claveEjercicio(e.nombre)]?.estado === "terminado").length}
                  aMedias={delDia.ejercicios.filter((e) => ["en_curso", "pausado"].includes(registros[claveEjercicio(e.nombre)]?.estado ?? "")).length}
                  total={delDia.ejercicios.length}
                />
              )}
              <MensajeError>{errorProgreso}</MensajeError>
              {delDia ? (
                <VistaRutinaDia
                  key={dia}
                  ejercicios={delDia.ejercicios}
                  progreso={dia === hoy ? { registros, ultimoPeso, onCambio: registrar } : undefined}
                />
              ) : (
                <div className="flex items-center gap-3 rounded-xl bg-white/[0.03] p-4 text-sm text-neutral-400">
                  <Moon size={18} /> Día de descanso. ¡Recuperar también es entrenar!
                </div>
              )}
              <p className="mt-4 text-xs text-neutral-500">
                {[
                  rutina.objetivo && `Objetivo: ${rutina.objetivo}`,
                  rutina.propia ? "Rutina armada por vos" : rutina.entrenador && `Armada por ${rutina.entrenador.name}`,
                  dia === hoy ? "Empezá, pausá o terminá cada ejercicio con sus botones; tocalo para anotar el peso o ver la técnica" : "Tocá un ejercicio para ver la técnica",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </>
          )}
        </Card>

        <Card
          titulo="Mis pagos"
          accion={
            <Link href="/dashboard/user/pagar" className="text-xs font-semibold text-red-400 hover:underline">
              Pagar cuota
            </Link>
          }
        >
          {user.pagos.length === 0 ? (
            <p className="text-sm text-neutral-500">Sin pagos registrados.</p>
          ) : (
            <ul className="divide-y divide-white/5">
              {user.pagos.slice(0, 6).map((p) => (
                <li key={p.id} className="py-2.5 text-sm">
                  <p className="text-neutral-200">
                    {formatoFecha(p.inicioMembresia)} al {formatoFecha(p.finMembresia)}
                  </p>
                  <p className="text-xs text-neutral-500">{formatoPesos(p.monto)}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

/** Barra con lo que lleva hecho hoy: terminados en verde/rojo y a medias en ámbar. */
function ProgresoHoy({ hechos, aMedias, total }: { hechos: number; aMedias: number; total: number }) {
  const completo = total > 0 && hechos === total;
  const pendientes = total - hechos - aMedias;
  // Papelitos cuando termina el último ejercicio (no al abrir la página con todo ya hecho)
  const antes = useRef(completo);
  const [festejo, setFestejo] = useState(false);
  useEffect(() => {
    const recien = completo && !antes.current;
    antes.current = completo;
    if (recien) {
      setFestejo(true);
      const t = setTimeout(() => setFestejo(false), 4500);
      return () => clearTimeout(t);
    }
  }, [completo]);
  return (
    <>
    {festejo && <Confeti />}
    <div className={cx("mb-4 rounded-xl border p-3", completo ? "border-emerald-500/30 bg-emerald-500/10" : "border-white/5 bg-white/[0.03]")}>
      <div className="mb-2 flex items-center justify-between gap-2 text-sm">
        <span className={cx("flex min-w-0 items-center gap-2 font-semibold", completo ? "text-emerald-300" : "text-white")}>
          {completo ? <PartyPopper size={16} /> : <TrendingUp size={16} className="text-red-400" />}
          {completo ? "¡Entrenamiento completo!" : hechos || aMedias ? "Vas muy bien, seguí así" : "Entrenamiento de hoy"}
        </span>
        <span className="shrink-0 text-xs tabular-nums text-neutral-400 sm:text-sm">
          {hechos}/{total} <span className="hidden sm:inline">terminados</span>
        </span>
      </div>
      <div className="flex h-2 gap-0.5 overflow-hidden rounded-full">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={cx("flex-1 transition-colors duration-500", i < hechos ? (completo ? "bg-emerald-500" : "bg-red-500") : i < hechos + aMedias ? "bg-amber-400" : "bg-white/10")}
          />
        ))}
      </div>
      {!completo && (aMedias > 0 || pendientes > 0) && (
        <p className="mt-2 text-xs text-neutral-500">
          {[aMedias && `${aMedias} a medias`, pendientes && `${pendientes} ${pendientes === 1 ? "pendiente" : "pendientes"}`].filter(Boolean).join(" · ")}
        </p>
      )}
      {completo && <p className="mt-2 text-xs text-emerald-200/80">¡Un día más para tu racha! Sumaste {total * 10 + 100} puntos hoy.</p>}
    </div>
    </>
  );
}
