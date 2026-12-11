"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarCheck, CalendarClock, Flame, Moon, PencilLine, Plus } from "lucide-react";
import { BadgeCuota, Card, Cargando, MensajeError, PageHeader, StatCard, cx } from "@/app/components/panel/ui";
import { useApi } from "@/app/components/panel/useApi";
import VistaRutinaDia, { type EjercicioVista } from "@/app/components/panel/VistaRutinaDia";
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
      <PageHeader titulo={`¡Hola, ${user.name.split(" ")[0]}!`} descripcion="Tu rutina, tu cuota y tus ingresos en un solo lugar." />

      {cuota.estado !== "al_dia" && (
        <div
          className={cx(
            "mb-6 flex items-center gap-3 rounded-2xl border p-4 text-sm",
            cuota.estado === "por_vencer" ? "border-amber-500/30 bg-amber-500/10 text-amber-200" : "border-red-500/30 bg-red-500/10 text-red-200"
          )}
        >
          <CalendarClock size={20} className="shrink-0" />
          {textoVencimiento(cuota.diasRestantes)} Podés renovarla en recepción.
        </div>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard
          etiqueta="Mi cuota"
          valor={<BadgeCuota estado={cuota.estado} diasRestantes={cuota.diasRestantes} />}
          detalle={cuota.vence ? `Vence el ${formatoFecha(cuota.vence)}` : "Sin pagos registrados"}
          icono={CalendarClock}
          tono={cuota.estado === "al_dia" ? "verde" : cuota.estado === "por_vencer" ? "amarillo" : "rojo"}
        />
        <StatCard etiqueta="Entrenamientos este mes" valor={ingresosMes} icono={Flame} tono="rojo" />
        <StatCard
          etiqueta="Último ingreso"
          valor={<span className="text-xl">{user.asistencias[0] ? formatoFecha(user.asistencias[0].fecha) : "—"}</span>}
          detalle={user.entrenador ? `Entrenador: ${user.entrenador.name}` : undefined}
          icono={CalendarCheck}
          tono="azul"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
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
                Armala vos con los ejercicios del catálogo (cada uno trae imagen y video) o pedísela a un entrenador.
              </p>
              <Link
                href="/dashboard/user/rutina"
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500"
              >
                <Plus size={16} /> Armar mi rutina
              </Link>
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
              {delDia ? (
                <VistaRutinaDia key={dia} ejercicios={delDia.ejercicios} />
              ) : (
                <div className="flex items-center gap-3 rounded-xl bg-white/[0.03] p-4 text-sm text-neutral-400">
                  <Moon size={18} /> Día de descanso. ¡Recuperar también es entrenar!
                </div>
              )}
              <p className="mt-4 text-xs text-neutral-500">
                {[
                  rutina.objetivo && `Objetivo: ${rutina.objetivo}`,
                  rutina.propia ? "Rutina armada por vos" : rutina.entrenador && `Armada por ${rutina.entrenador.name}`,
                  "Tocá un ejercicio para ver la técnica",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </>
          )}
        </Card>

        <Card titulo="Mis pagos">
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
