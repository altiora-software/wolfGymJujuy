"use client";
// Uso de la app: cuántos clientes la usan, cuándo y para qué. Pensado para mostrarle al dueño
// que la app se usa de verdad (y bajar los datos a Excel para armar reportes).

import { useState } from "react";
import { Activity, CalendarDays, Download, DoorOpen, Dumbbell, Globe, Smartphone, Users } from "lucide-react";
import { Boton, Card, Cargando, MensajeError, PageHeader, StatCard, Vacio, cx } from "@/app/components/panel/ui";
import { useApi } from "@/app/components/panel/useApi";
import { formatoFecha } from "@/lib/membresia";

type Reporte = {
  dias: number;
  clientesActivos: number;
  uso: { algunaVez: number; hoy: number; semana: number; mes: number };
  periodo: { clientes: number; vistas: number; ejercicios: number; comprobantes: number; ingresos: number; visitantesWeb: number };
  serie: { dia: string; clientes: number; acciones: number; ingresos: number; visitantesWeb: number }[];
  porDispositivo: { dispositivo: string; clientes: number; vistas: number }[];
  porHora: { hora: number; acciones: number }[];
  secciones: { ruta: string; vistas: number; clientes: number }[];
  acciones: { tipo: string; cantidad: number }[];
  topClientes: { id: string; nombre: string; dias_activos: number; acciones: number; ultimo_uso: string; ingresos: number }[];
  instalada: { conDatos: number; instalada: number };
};

const PERIODOS = [7, 30, 90, 365];

const SECCIONES: Record<string, string> = {
  "/dashboard/user": "Mi entrenamiento (inicio)",
  "/dashboard/user/logros": "Mis logros",
  "/dashboard/user/progreso": "Mi progreso",
  "/dashboard/user/plantillas": "Rutinas del gym",
  "/dashboard/user/rutina": "Armar mi rutina",
  "/dashboard/user/pagar": "Pagar mi cuota",
};

const ACCIONES: Record<string, string> = {
  login: "Ingresos al panel con email",
  login_dni: "Ingresos al panel con DNI",
  logout: "Cierres de sesión",
  kiosco_entrada: "Entradas marcadas en el kiosco",
  kiosco_salida: "Salidas marcadas en el kiosco",
  kiosco_rechazo: "Rechazos en el kiosco (cuota o cuenta)",
  ejercicio_marcado: "Ejercicios marcados",
  rutina_propia: "Rutinas armadas por clientes",
  plantilla_usada: "Rutinas del gym cargadas",
  rutina_asignada: "Rutinas armadas por entrenadores",
  plantilla_asignada: "Plantillas asignadas",
  comprobante_enviado: "Comprobantes enviados",
  comprobante_revisado: "Comprobantes revisados",
  pago_registrado: "Pagos registrados",
};

const DISPOSITIVOS: Record<string, string> = { celular: "Celular", tablet: "Tablet", escritorio: "Computadora", desconocido: "Sin dato" };

const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);
const diaCorto = (d: string) => {
  const [, m, dd] = d.split("-");
  return `${dd}/${m}`;
};

function descargarCsv(r: Reporte) {
  const filas = [
    ["Día", "Clientes que usaron la app", "Acciones en la app", "Ingresos al gym (kiosco)", "Visitantes de la web"],
    ...r.serie.map((s) => [s.dia, s.clientes, s.acciones, s.ingresos, s.visitantesWeb]),
    [],
    ["Cliente", "Días que usó la app", "Acciones", "Último uso", "Ingresos al gym"],
    ...r.topClientes.map((c) => [c.nombre, c.dias_activos, c.acciones, formatoFecha(c.ultimo_uso), c.ingresos]),
  ];
  const csv = filas.map((f) => f.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `wolfgym-uso-app-${r.dias}-dias.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function UsoApp() {
  const [dias, setDias] = useState(30);
  const { data, cargando, error } = useApi<Reporte>(`/api/admin/uso?dias=${dias}`);

  return (
    <>
      <PageHeader
        titulo="Uso de la app"
        descripcion="Cuántos clientes usan la app, cuándo y para qué. Todo sale de la base del gimnasio."
        acciones={
          <>
            <div className="flex rounded-xl bg-white/5 p-1 ring-1 ring-white/10">
              {PERIODOS.map((p) => (
                <button
                  key={p}
                  onClick={() => setDias(p)}
                  className={cx("rounded-lg px-3 py-1.5 text-xs font-semibold transition", dias === p ? "bg-red-600 text-white" : "text-neutral-400 hover:text-white")}
                >
                  {p === 365 ? "1 año" : `${p} días`}
                </button>
              ))}
            </div>
            {data && (
              <Boton variante="secundario" tamano="sm" onClick={() => descargarCsv(data)}>
                <Download size={14} /> Excel (CSV)
              </Boton>
            )}
          </>
        }
      />
      <MensajeError>{error}</MensajeError>
      {cargando && !data ? (
        <Cargando />
      ) : data ? (
        <Contenido r={data} />
      ) : null}
    </>
  );
}

function Contenido({ r }: { r: Reporte }) {
  const adopcion = pct(r.periodo.clientes, r.clientesActivos);
  const maxDia = Math.max(1, ...r.serie.map((s) => Math.max(s.clientes, s.ingresos)));
  const maxHora = Math.max(1, ...r.porHora.map((h) => h.acciones));
  const totalVistasDisp = r.porDispositivo.reduce((a, d) => a + d.vistas, 0);
  const promedioDiario = r.serie.length ? (r.serie.reduce((a, s) => a + s.clientes, 0) / r.serie.length).toFixed(1) : "0";
  const horaPico = r.porHora.reduce((a, h) => (h.acciones > a.acciones ? h : a), r.porHora[0]);
  // Con muchos días se agrupan las barras para que entren
  const paso = r.serie.length > 60 ? 7 : 1;
  const barras =
    paso === 1
      ? r.serie
      : Array.from({ length: Math.ceil(r.serie.length / paso) }, (_, i) => {
          const g = r.serie.slice(i * paso, i * paso + paso);
          return { dia: g[0].dia, clientes: Math.max(...g.map((s) => s.clientes)), ingresos: Math.round(g.reduce((a, s) => a + s.ingresos, 0) / g.length), acciones: 0, visitantesWeb: 0 };
        });
  const maxBarra = paso === 1 ? maxDia : Math.max(1, ...barras.map((b) => Math.max(b.clientes, b.ingresos)));

  return (
    <div className="space-y-6">
      {/* Frase lista para mostrar */}
      <div className="rounded-2xl border border-red-500/20 bg-gradient-to-br from-red-600/15 to-transparent p-5 sm:p-6">
        <p className="text-sm uppercase tracking-widest text-red-400">Últimos {r.dias === 365 ? "12 meses" : `${r.dias} días`}</p>
        <p className="mt-2 text-xl font-bold leading-snug text-white sm:text-2xl">
          {r.periodo.clientes} de {r.clientesActivos} clientes activos usaron la app ({adopcion}%).
        </p>
        <p className="mt-1 text-sm text-neutral-300">
          Marcaron {r.periodo.ejercicios.toLocaleString("es-AR")} ejercicios, abrieron {r.periodo.vistas.toLocaleString("es-AR")} pantallas y registraron{" "}
          {r.periodo.ingresos.toLocaleString("es-AR")} ingresos al gimnasio con su DNI.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard etiqueta="Usaron la app hoy" valor={r.uso.hoy} detalle="Clientes distintos" icono={Activity} tono="rojo" />
        <StatCard etiqueta="Últimos 7 días" valor={r.uso.semana} detalle={`${pct(r.uso.semana, r.clientesActivos)}% de los clientes activos`} icono={CalendarDays} tono="verde" />
        <StatCard etiqueta="Últimos 30 días" valor={r.uso.mes} detalle={`${pct(r.uso.mes, r.clientesActivos)}% de los clientes activos`} icono={Users} tono="azul" />
        <StatCard etiqueta="Alguna vez" valor={r.uso.algunaVez} detalle="Clientes que usaron la app desde el inicio" icono={Smartphone} />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard etiqueta="Ejercicios marcados" valor={r.periodo.ejercicios.toLocaleString("es-AR")} detalle="En el período" icono={Dumbbell} />
        <StatCard etiqueta="Ingresos con DNI" valor={r.periodo.ingresos.toLocaleString("es-AR")} detalle="Pasadas por el kiosco" icono={DoorOpen} />
        <StatCard etiqueta="Promedio por día" valor={promedioDiario} detalle="Clientes que usan la app" icono={Activity} />
        <StatCard etiqueta="Visitantes de la web" valor={r.periodo.visitantesWeb.toLocaleString("es-AR")} detalle="Personas distintas sin cuenta" icono={Globe} />
      </div>

      <Card titulo="Uso por día">
        <div className="mb-3 flex flex-wrap gap-4 text-xs text-neutral-400">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-red-500" /> Clientes que usaron la app</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-sky-500/70" /> Ingresos al gym (kiosco)</span>
          {paso > 1 && <span>Cada barra es una semana (máximo diario de clientes y promedio de ingresos)</span>}
        </div>
        <div className="flex h-48 items-end gap-[2px] sm:gap-1">
          {barras.map((s) => (
            <div key={s.dia} className="group relative flex h-full min-w-0 flex-1 items-end gap-[1px]" title={`${diaCorto(s.dia)}: ${s.clientes} clientes en la app, ${s.ingresos} ingresos`}>
              <div className="w-1/2 rounded-t bg-red-500 transition group-hover:bg-red-400" style={{ height: `${(s.clientes / maxBarra) * 100}%`, minHeight: s.clientes ? 2 : 0 }} />
              <div className="w-1/2 rounded-t bg-sky-500/70 transition group-hover:bg-sky-400" style={{ height: `${(s.ingresos / maxBarra) * 100}%`, minHeight: s.ingresos ? 2 : 0 }} />
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[10px] tabular-nums text-neutral-500">
          <span>{diaCorto(barras[0].dia)}</span>
          <span>{diaCorto(barras[Math.floor(barras.length / 2)].dia)}</span>
          <span>{diaCorto(barras[barras.length - 1].dia)}</span>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card titulo="A qué hora la usan">
          <div className="flex h-32 items-end gap-[2px]">
            {r.porHora.map((h) => (
              <div
                key={h.hora}
                title={`${h.hora}:00 hs: ${h.acciones} acciones`}
                className={cx("flex-1 rounded-t", h.hora === horaPico.hora && h.acciones ? "bg-red-500" : "bg-white/15")}
                style={{ height: `${(h.acciones / maxHora) * 100}%`, minHeight: h.acciones ? 2 : 0 }}
              />
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-neutral-500">
            <span>0 hs</span><span>6 hs</span><span>12 hs</span><span>18 hs</span><span>23 hs</span>
          </div>
          {horaPico.acciones > 0 && <p className="mt-3 text-sm text-neutral-400">Hora de más uso: <b className="text-white">{horaPico.hora}:00 a {horaPico.hora + 1}:00 hs</b></p>}
        </Card>

        <Card titulo="Desde dónde la usan">
          {r.porDispositivo.length === 0 ? (
            <p className="text-sm text-neutral-500">Todavía no hay datos. Se empiezan a juntar desde que se activó la medición.</p>
          ) : (
            <ul className="space-y-3">
              {r.porDispositivo.map((d) => (
                <Barra key={d.dispositivo} etiqueta={DISPOSITIVOS[d.dispositivo] ?? d.dispositivo} valor={pct(d.vistas, totalVistasDisp)} detalle={`${d.clientes} clientes`} />
              ))}
            </ul>
          )}
          {r.instalada.conDatos > 0 && (
            <p className="mt-4 text-sm text-neutral-400">
              {r.instalada.instalada} de {r.instalada.conDatos} clientes la abren como app instalada en el celular.
            </p>
          )}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card titulo="Pantallas más usadas por los clientes">
          {r.secciones.length === 0 ? (
            <p className="text-sm text-neutral-500">Todavía no hay datos.</p>
          ) : (
            <ul className="space-y-3">
              {r.secciones.map((s) => (
                <Barra key={s.ruta} etiqueta={SECCIONES[s.ruta] ?? s.ruta} valor={pct(s.vistas, r.secciones[0].vistas)} detalle={`${s.vistas} veces · ${s.clientes} clientes`} />
              ))}
            </ul>
          )}
        </Card>

        <Card titulo="Qué se hizo en la app">
          {r.acciones.length === 0 ? (
            <p className="text-sm text-neutral-500">Todavía no hay datos.</p>
          ) : (
            <ul className="divide-y divide-white/5">
              {r.acciones.map((a) => (
                <li key={a.tipo} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className="text-neutral-300">{ACCIONES[a.tipo] ?? a.tipo}</span>
                  <span className="font-semibold tabular-nums text-white">{a.cantidad.toLocaleString("es-AR")}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card titulo="Clientes que más la usan">
        {r.topClientes.length === 0 ? (
          <Vacio titulo="Sin uso en este período" descripcion="Cuando los clientes abran su panel o marquen ejercicios, van a aparecer acá." />
        ) : (
          <div className="-mx-4 overflow-x-auto sm:mx-0">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-neutral-500">
                  <th className="px-4 py-2 font-medium sm:px-2">Cliente</th>
                  <th className="px-2 py-2 text-right font-medium">Días que la usó</th>
                  <th className="px-2 py-2 text-right font-medium">Acciones</th>
                  <th className="px-2 py-2 text-right font-medium">Ingresos al gym</th>
                  <th className="px-4 py-2 text-right font-medium sm:px-2">Último uso</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {r.topClientes.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-2.5 text-neutral-200 sm:px-2">{c.nombre}</td>
                    <td className="px-2 py-2.5 text-right tabular-nums text-white">{c.dias_activos}</td>
                    <td className="px-2 py-2.5 text-right tabular-nums text-neutral-300">{c.acciones}</td>
                    <td className="px-2 py-2.5 text-right tabular-nums text-neutral-300">{c.ingresos}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-neutral-400 sm:px-2">{formatoFecha(c.ultimo_uso)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <p className="text-xs leading-relaxed text-neutral-500">
        &quot;Usó la app&quot; cuenta a un cliente que abrió su panel, marcó un ejercicio o mandó un comprobante. Los ejercicios y comprobantes se cuentan desde
        siempre; las pantallas abiertas, el dispositivo y la web se miden desde que se activó la analítica.
      </p>
    </div>
  );
}

function Barra({ etiqueta, valor, detalle }: { etiqueta: string; valor: number; detalle: string }) {
  return (
    <li>
      <div className="mb-1 flex items-center justify-between gap-3 text-sm">
        <span className="truncate text-neutral-200">{etiqueta}</span>
        <span className="shrink-0 text-xs text-neutral-500">{detalle}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/5">
        <div className="h-full rounded-full bg-red-500" style={{ width: `${Math.max(2, valor)}%` }} />
      </div>
    </li>
  );
}
