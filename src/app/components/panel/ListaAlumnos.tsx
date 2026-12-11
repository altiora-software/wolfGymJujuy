"use client";
// Clientes con su rutina: el entrenador o el administrador elige a quién armarle o cambiarle la rutina.

import { useMemo, useState } from "react";
import Link from "next/link";
import { ClipboardList, DoorOpen, Plus, Search, UserCheck } from "lucide-react";
import { Badge, BadgeCuota, Cargando, MensajeError, PageHeader, StatCard, Vacio, claseInput, cx } from "./ui";
import { useApi } from "./useApi";
import { formatoFecha, formatoHora, type EstadoCuota } from "@/lib/membresia";

type Cliente = {
  id: string;
  name: string;
  dni: string | null;
  telefono: string | null;
  esMio: boolean;
  entrenador: string | null;
  cuota: { estado: EstadoCuota; vence: string | null; diasRestantes: number | null };
  vinoHoy: string | null;
  rutina: { id: string; nombre: string; propia: boolean; updatedAt: string; _count: { dias: number } } | null;
};

type Respuesta = { yo: { name: string; role: string }; clientes: Cliente[] };

/** Lista de clientes para armarles la rutina. `base` es la ruta del editor (panel de entrenador o de admin). */
export default function ListaAlumnos({ base }: { base: string }) {
  const { data, cargando, error } = useApi<Respuesta>("/api/trainer/clientes");
  const [busqueda, setBusqueda] = useState("");
  const esAdmin = data?.yo.role === "ADMIN";
  const [vista, setVista] = useState<"mios" | "todos" | "sin_rutina" | "hoy">("mios");
  const vistaReal = esAdmin && vista === "mios" ? "todos" : vista;

  const lista = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return (data?.clientes ?? [])
      .filter((c) => {
        if (vistaReal === "mios") return c.esMio;
        if (vistaReal === "sin_rutina") return !c.rutina;
        if (vistaReal === "hoy") return Boolean(c.vinoHoy);
        return true;
      })
      .filter((c) => !q || c.name.toLowerCase().includes(q) || (c.dni ?? "").includes(q));
  }, [data, busqueda, vistaReal]);

  const total = data?.clientes ?? [];
  const mios = total.filter((c) => c.esMio);

  const pestañas = [
    ...(esAdmin ? [] : [{ id: "mios" as const, label: "Mis alumnos", n: mios.length }]),
    { id: "hoy" as const, label: "Vinieron hoy", n: total.filter((c) => c.vinoHoy).length },
    { id: "sin_rutina" as const, label: "Sin rutina", n: total.filter((c) => !c.rutina).length },
    { id: "todos" as const, label: "Todos los clientes", n: total.length },
  ];

  return (
    <>
      <PageHeader
        titulo={esAdmin ? "Rutinas" : data ? `Hola, ${data.yo.name.split(" ")[0]}` : "Alumnos y rutinas"}
        descripcion="Elegí un cliente para armarle o actualizarle la rutina de la semana. Después la podés asignar también a otros clientes."
      />
      <MensajeError>{error}</MensajeError>
      {cargando && !data ? (
        <Cargando />
      ) : (
        <>
          <div className="mb-8 grid gap-4 sm:grid-cols-3">
            <StatCard etiqueta={esAdmin ? "Clientes activos" : "Mis alumnos"} valor={esAdmin ? total.length : mios.length} icono={UserCheck} tono="verde" />
            <StatCard etiqueta="Vinieron hoy" valor={total.filter((c) => c.vinoHoy).length} icono={DoorOpen} tono="azul" />
            <StatCard etiqueta="Sin rutina armada" valor={total.filter((c) => !c.rutina).length} icono={ClipboardList} tono="amarillo" />
          </div>

          <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2">
              {pestañas.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setVista(p.id)}
                  className={cx(
                    "rounded-full px-3 py-1.5 text-xs font-medium ring-1 transition",
                    vistaReal === p.id ? "bg-red-600 text-white ring-red-600" : "text-neutral-400 ring-white/10 hover:text-white"
                  )}
                >
                  {p.label} <span className="ml-1 opacity-60">{p.n}</span>
                </button>
              ))}
            </div>
            <div className="relative w-full lg:max-w-xs">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
              <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar por nombre o DNI" className={cx(claseInput, "pl-9")} />
            </div>
          </div>

          {lista.length === 0 ? (
            <Vacio
              titulo="No hay clientes para mostrar"
              descripcion={vistaReal === "mios" ? "Cuando armes una rutina a un cliente, queda como alumno tuyo. Mirá en “Todos los clientes”." : undefined}
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {lista.map((c) => (
                <Link
                  key={c.id}
                  href={`${base}/${c.id}`}
                  className="group rounded-2xl border border-white/5 bg-neutral-900/80 p-5 transition hover:-translate-y-0.5 hover:border-red-500/30 hover:bg-neutral-900"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-white">{c.name}</p>
                      <p className="text-xs tabular-nums text-neutral-500">DNI {c.dni ?? "—"}</p>
                    </div>
                    <BadgeCuota estado={c.cuota.estado} diasRestantes={c.cuota.diasRestantes} />
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {c.vinoHoy && <Badge tono="azul">Vino hoy {formatoHora(c.vinoHoy)}</Badge>}
                    {c.entrenador && !c.esMio && <Badge>Con {c.entrenador}</Badge>}
                    {c.rutina?.propia && <Badge tono="amarillo">Rutina propia</Badge>}
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-4 text-sm">
                    {c.rutina ? (
                      <span className="text-neutral-300">
                        {c.rutina.nombre}
                        <span className="block text-xs text-neutral-500">
                          {c.rutina._count.dias} días · actualizada {formatoFecha(c.rutina.updatedAt)}
                        </span>
                      </span>
                    ) : (
                      <span className="text-neutral-500">Sin rutina</span>
                    )}
                    <span className="flex items-center gap-1 text-xs font-semibold text-red-400 group-hover:text-red-300">
                      {c.rutina ? <ClipboardList size={14} /> : <Plus size={14} />} {c.rutina ? "Editar" : "Armar"}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
