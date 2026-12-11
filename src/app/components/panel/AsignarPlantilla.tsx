"use client";
// Modales para trabajar con plantillas: asignar una plantilla a varios clientes y elegir una plantilla.

import { useMemo, useState } from "react";
import { Check, LayoutTemplate, Search } from "lucide-react";
import { Badge, Boton, Cargando, MensajeError, Modal, claseInput, cx } from "./ui";
import { enviar, useApi } from "./useApi";
import { claveEjercicio } from "@/lib/ejercicios";

export type PlantillaResumen = {
  id: string;
  nombre: string;
  objetivo: string | null;
  nivel: string | null;
  publica: boolean;
  updatedAt: string;
  entrenador: { name: string } | null;
  enUso: number;
  dias: { diaSemana: number; titulo: string | null; ejercicios: number }[];
  grupos: string[];
  ejercicios: number;
};

export const NOMBRE_NIVEL: Record<string, string> = { principiante: "Principiante", intermedio: "Intermedio", avanzado: "Avanzado" };

type ClienteLista = {
  id: string;
  name: string;
  dni: string | null;
  esMio: boolean;
  rutina: { nombre: string } | null;
};

/** Asigna una plantilla a los clientes que se elijan (a cada uno le archiva la rutina que tenía). */
export default function AsignarPlantilla({
  plantilla,
  onCerrar,
  onHecho,
}: {
  plantilla: { id: string; nombre: string };
  onCerrar: () => void;
  onHecho?: (n: number) => void;
}) {
  const { data, cargando } = useApi<{ yo: { role: string }; clientes: ClienteLista[] }>("/api/trainer/clientes");
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<"todos" | "sin_rutina" | "mios">("todos");
  const [elegidos, setElegidos] = useState<string[]>([]);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listo, setListo] = useState<number | null>(null);

  const visibles = useMemo(() => {
    const q = claveEjercicio(busqueda);
    return (data?.clientes ?? []).filter(
      (c) =>
        (filtro === "todos" || (filtro === "sin_rutina" ? !c.rutina : c.esMio)) &&
        (!q || claveEjercicio(c.name).includes(q) || (c.dni ?? "").includes(q))
    );
  }, [data, busqueda, filtro]);

  const alternar = (id: string) => setElegidos((e) => (e.includes(id) ? e.filter((x) => x !== id) : [...e, id]));
  const todosVisibles = visibles.length > 0 && visibles.every((c) => elegidos.includes(c.id));

  const asignar = async () => {
    setGuardando(true);
    setError(null);
    try {
      const res = await enviar<{ asignadaA: number }>(`/api/plantillas/${plantilla.id}/asignar`, "POST", { clientes: elegidos });
      setListo(res.asignadaA);
      onHecho?.(res.asignadaA);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal abierto onCerrar={onCerrar} titulo={`Asignar “${plantilla.nombre}”`} descripcion="Elegí a quién dársela. La rutina que tenía cada uno queda en su historial." ancho="max-w-2xl">
      {listo != null ? (
        <div className="space-y-4">
          <p className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
            Listo, la rutina quedó asignada a {listo} {listo === 1 ? "cliente" : "clientes"}.
          </p>
          <div className="flex justify-end">
            <Boton onClick={onCerrar}>Cerrar</Boton>
          </div>
        </div>
      ) : cargando && !data ? (
        <Cargando />
      ) : (
        <>
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
            <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className={cx(claseInput, "pl-9")} placeholder="Buscar por nombre o DNI" autoFocus />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {[
              { id: "todos" as const, label: "Todos" },
              { id: "sin_rutina" as const, label: "Sin rutina" },
              ...(data?.yo.role === "TRAINER" ? [{ id: "mios" as const, label: "Mis alumnos" }] : []),
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFiltro(f.id)}
                className={cx("rounded-full px-3 py-1 text-xs font-medium ring-1 transition", filtro === f.id ? "bg-red-600 text-white ring-red-600" : "text-neutral-300 ring-white/10 hover:bg-white/5")}
              >
                {f.label}
              </button>
            ))}
            <button
              onClick={() =>
                setElegidos((e) => (todosVisibles ? e.filter((id) => !visibles.some((c) => c.id === id)) : [...new Set([...e, ...visibles.map((c) => c.id)])]))
              }
              className="ml-auto text-xs font-medium text-red-400 hover:text-red-300"
            >
              {todosVisibles ? "Quitar los de la lista" : `Elegir los ${visibles.length} de la lista`}
            </button>
          </div>
          <div className="mt-3 grid max-h-80 gap-1.5 overflow-y-auto sm:grid-cols-2">
            {visibles.map((c) => {
              const si = elegidos.includes(c.id);
              return (
                <label
                  key={c.id}
                  className={cx("flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-sm transition", si ? "border-red-500/40 bg-red-600/10" : "border-white/5 hover:bg-white/[0.04]")}
                >
                  <input type="checkbox" checked={si} onChange={() => alternar(c.id)} className="h-4 w-4 accent-red-600" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-white">{c.name}</span>
                    <span className="block truncate text-xs text-neutral-500">
                      DNI {c.dni ?? "—"} · {c.rutina ? `tiene “${c.rutina.nombre}”` : "sin rutina"}
                    </span>
                  </span>
                </label>
              );
            })}
            {visibles.length === 0 && <p className="text-sm text-neutral-500">No hay clientes con ese filtro.</p>}
          </div>
          <MensajeError>{error}</MensajeError>
          <div className="mt-5 flex justify-end gap-2">
            <Boton variante="secundario" onClick={onCerrar}>
              Cancelar
            </Boton>
            <Boton onClick={asignar} cargando={guardando} disabled={!elegidos.length}>
              <Check size={16} /> Asignar a {elegidos.length} {elegidos.length === 1 ? "cliente" : "clientes"}
            </Boton>
          </div>
        </>
      )}
    </Modal>
  );
}

/** Lista de plantillas con buscador para elegir una. */
export function ElegirPlantilla({
  onCerrar,
  onElegir,
  titulo = "Elegí una plantilla",
  descripcion = "Se carga en el editor para que la ajustes antes de guardar.",
}: {
  onCerrar: () => void;
  onElegir: (id: string, nombre: string) => void;
  titulo?: string;
  descripcion?: string;
}) {
  const { data, cargando, error } = useApi<{ plantillas: PlantillaResumen[] }>("/api/plantillas");
  const [busqueda, setBusqueda] = useState("");
  const q = claveEjercicio(busqueda);
  const lista = (data?.plantillas ?? []).filter((p) => !q || claveEjercicio(`${p.nombre} ${p.objetivo ?? ""}`).includes(q));

  return (
    <Modal abierto onCerrar={onCerrar} titulo={titulo} descripcion={descripcion} ancho="max-w-2xl">
      <div className="relative">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
        <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className={cx(claseInput, "pl-9")} placeholder="Buscar plantilla..." autoFocus />
      </div>
      <MensajeError>{error}</MensajeError>
      {cargando && !data ? (
        <Cargando />
      ) : lista.length === 0 ? (
        <p className="py-10 text-center text-sm text-neutral-500">
          {data?.plantillas.length ? "No hay plantillas con ese nombre." : "Todavía no hay plantillas. Crealas desde la sección Plantillas."}
        </p>
      ) : (
        <div className="mt-4 grid max-h-96 gap-2 overflow-y-auto sm:grid-cols-2">
          {lista.map((p) => (
            <button
              key={p.id}
              onClick={() => onElegir(p.id, p.nombre)}
              className="flex items-start gap-3 rounded-xl border border-white/5 bg-white/[0.03] p-3 text-left transition hover:border-red-500/30 hover:bg-white/[0.06]"
            >
              <LayoutTemplate size={18} className="mt-0.5 shrink-0 text-red-400" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-white">{p.nombre}</span>
                <span className="block text-xs text-neutral-500">
                  {p.dias.length} {p.dias.length === 1 ? "día" : "días"} · {p.ejercicios} ejercicios{p.objetivo ? ` · ${p.objetivo}` : ""}
                </span>
                {p.nivel && (
                  <span className="mt-1.5 inline-block">
                    <Badge>{NOMBRE_NIVEL[p.nivel] ?? p.nivel}</Badge>
                  </span>
                )}
              </span>
            </button>
          ))}
        </div>
      )}
    </Modal>
  );
}
