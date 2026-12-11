"use client";

import Link from "next/link";
import { AlertTriangle, CalendarClock, FileCheck2, DollarSign, DoorOpen, UserCheck, UserCog } from "lucide-react";
import { BadgeCuota, Card, Cargando, MensajeError, PageHeader, StatCard, Vacio } from "@/app/components/panel/ui";
import { useApi } from "@/app/components/panel/useApi";
import { formatoFecha, formatoHora, formatoPesos, type EstadoCuota } from "@/lib/membresia";

type ClienteCuota = { id: string; name: string; dni: string | null; estado: EstadoCuota; vence: string | null; diasRestantes: number | null };

type Resumen = {
  totales: {
    clientes: number;
    clientesActivos: number;
    alDia: number;
    porVencer: number;
    vencidas: number;
    entrenadores: number;
    ingresosHoy: number;
    recaudacionMes: number;
    pagosMes: number;
    comprobantesPendientes: number;
  };
  porVencer: ClienteCuota[];
  vencidas: ClienteCuota[];
  ultimosIngresos: { id: string; fecha: string; user: { name: string; role: string } }[];
};

export default function ResumenAdmin() {
  const { data, cargando, error } = useApi<Resumen>("/api/admin/resumen");
  const mes = new Date().toLocaleDateString("es-AR", { month: "long" });

  return (
    <>
      <PageHeader titulo="Resumen del gimnasio" descripcion="Cómo viene el día, las cuotas y la caja del mes." />
      <MensajeError>{error}</MensajeError>
      {cargando && !data ? (
        <Cargando />
      ) : data ? (
        <div className="space-y-6">
          {data.totales.comprobantesPendientes > 0 && (
            <Link
              href="/dashboard/admin/pagos"
              className="flex items-center gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200 transition hover:bg-amber-500/15"
            >
              <FileCheck2 size={20} className="shrink-0" />
              <span className="flex-1">
                Hay <b>{data.totales.comprobantesPendientes}</b> {data.totales.comprobantesPendientes === 1 ? "comprobante" : "comprobantes"} de transferencia esperando revisión.
              </span>
              <span className="font-semibold">Revisar →</span>
            </Link>
          )}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard etiqueta="Clientes activos" valor={data.totales.clientesActivos} detalle={`${data.totales.clientes} registrados en total`} icono={UserCheck} tono="verde" />
            <StatCard etiqueta="Ingresos de hoy" valor={data.totales.ingresosHoy} detalle="Marcados con DNI" icono={DoorOpen} tono="azul" />
            <StatCard etiqueta={`Recaudado en ${mes}`} valor={formatoPesos(data.totales.recaudacionMes)} detalle={`${data.totales.pagosMes} pagos registrados`} icono={DollarSign} tono="rojo" />
            <StatCard etiqueta="Entrenadores" valor={data.totales.entrenadores} detalle="Activos" icono={UserCog} />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <EstadoBloque etiqueta="Cuotas al día" valor={data.totales.alDia} total={data.totales.clientesActivos} color="bg-emerald-500" />
            <EstadoBloque etiqueta="Vencen en 7 días" valor={data.totales.porVencer} total={data.totales.clientesActivos} color="bg-amber-500" />
            <EstadoBloque etiqueta="Vencidas o sin pago" valor={data.totales.vencidas} total={data.totales.clientesActivos} color="bg-red-500" />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <ListaCuotas titulo="Por vencer" icono={<CalendarClock size={16} className="text-amber-400" />} clientes={data.porVencer} vacio="Ninguna cuota vence esta semana." />
            <ListaCuotas titulo="Vencidas" icono={<AlertTriangle size={16} className="text-red-400" />} clientes={data.vencidas} vacio="No hay cuotas vencidas. ¡Bien!" />
            <Card titulo="Últimos ingresos de hoy" accion={<Link href="/dashboard/admin/ingresos" className="text-xs text-red-400 hover:underline">Ver todos</Link>}>
              {data.ultimosIngresos.length === 0 ? (
                <p className="text-sm text-neutral-500">Todavía no ingresó nadie hoy.</p>
              ) : (
                <ul className="divide-y divide-white/5">
                  {data.ultimosIngresos.map((i) => (
                    <li key={i.id} className="flex items-center justify-between py-2.5 text-sm">
                      <span className="text-neutral-200">
                        {i.user.name}
                        {i.user.role === "TRAINER" && <span className="ml-2 text-xs text-sky-400">Entrenador</span>}
                      </span>
                      <span className="tabular-nums text-neutral-500">{formatoHora(i.fecha)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      ) : (
        <Vacio titulo="Sin datos" />
      )}
    </>
  );
}

function EstadoBloque({ etiqueta, valor, total, color }: { etiqueta: string; valor: number; total: number; color: string }) {
  const pct = total ? Math.round((valor / total) * 100) : 0;
  return (
    <div className="rounded-2xl border border-white/5 bg-neutral-900/80 p-5">
      <div className="flex items-baseline justify-between">
        <p className="text-sm text-neutral-400">{etiqueta}</p>
        <p className="text-2xl font-bold tabular-nums">{valor}</p>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/5">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 text-xs text-neutral-500">{pct}% de los clientes activos</p>
    </div>
  );
}

function ListaCuotas({ titulo, icono, clientes, vacio }: { titulo: string; icono: React.ReactNode; clientes: ClienteCuota[]; vacio: string }) {
  return (
    <Card
      titulo={titulo}
      accion={
        <Link href="/dashboard/admin/clientes" className="flex items-center gap-1 text-xs text-red-400 hover:underline">
          {icono} Gestionar
        </Link>
      }
    >
      {clientes.length === 0 ? (
        <p className="text-sm text-neutral-500">{vacio}</p>
      ) : (
        <ul className="divide-y divide-white/5">
          {clientes.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
              <div className="min-w-0">
                <p className="truncate text-neutral-200">{c.name}</p>
                <p className="text-xs text-neutral-500">Vence {formatoFecha(c.vence)}</p>
              </div>
              <BadgeCuota estado={c.estado} diasRestantes={c.diasRestantes} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
