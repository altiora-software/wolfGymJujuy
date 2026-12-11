"use client";
// Clientes con su rutina y su progreso: el entrenador o el administrador elige a quién armarle la rutina,
// asigna plantillas a varios de una vez y ve cómo viene entrenando cada uno.

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  CheckSquare,
  ClipboardList,
  DoorOpen,
  LayoutGrid,
  LayoutTemplate,
  List,
  Plus,
  Search,
  Square,
  TrendingUp,
  UserCheck,
  X,
} from "lucide-react";
import { Badge, BadgeCuota, Boton, Cargando, MensajeError, Modal, PageHeader, StatCard, Vacio, claseInput, cx } from "./ui";
import { enviar, useApi } from "./useApi";
import { ElegirPlantilla } from "./AsignarPlantilla";
import ProgresoVista, { type DatosProgreso } from "./ProgresoVista";
import { claveEjercicio } from "@/lib/ejercicios";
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
  rutina: { id: string; nombre: string; propia: boolean; updatedAt: string; origen: { nombre: string } | null; _count: { dias: number } } | null;
  estaSemana: number;
  ultimoEntreno: string | null;
};

type Respuesta = { yo: { name: string; role: string }; clientes: Cliente[] };

type Vista = "mios" | "todos" | "sin_rutina" | "hoy" | "inactivos";
type Orden = "nombre" | "actividad" | "sin_actividad" | "rutina_vieja";

const POR_PAGINA = 24;
const MS_DIA = 24 * 60 * 60 * 1000;

const diasDesde = (fecha: string | null) => (fecha ? Math.floor((Date.now() - new Date(fecha).getTime()) / MS_DIA) : null);

function textoUltimo(fecha: string | null) {
  const d = diasDesde(fecha);
  if (d == null) return "Nunca registró";
  if (d <= 0) return "Entrenó hoy";
  if (d === 1) return "Entrenó ayer";
  return `Hace ${d} días`;
}

/** Lista de clientes para armarles la rutina. `base` es la ruta del editor (panel de entrenador o de admin). */
export default function ListaAlumnos({ base, plantillas }: { base: string; plantillas: string }) {
  const { data, cargando, error, recargar } = useApi<Respuesta>("/api/trainer/clientes");
  const [busqueda, setBusqueda] = useState("");
  const esAdmin = data?.yo.role === "ADMIN";
  const [vista, setVista] = useState<Vista>("mios");
  const vistaReal = esAdmin && vista === "mios" ? "todos" : vista;
  const [orden, setOrden] = useState<Orden>("nombre");
  // Recordamos cómo le gusta ver la lista a cada uno (solo se muestra después de cargar, así que no choca con el render del servidor)
  const [modo, setModo] = useState<"tarjetas" | "lista">(() =>
    typeof window !== "undefined" && localStorage.getItem("wolf-vista-alumnos") === "lista" ? "lista" : "tarjetas"
  );
  const [mostrar, setMostrar] = useState(POR_PAGINA);
  const [elegidos, setElegidos] = useState<string[]>([]);
  const [eligiendoPlantilla, setEligiendoPlantilla] = useState(false);
  const [asignando, setAsignando] = useState(false);
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);
  const [viendoProgreso, setViendoProgreso] = useState<Cliente | null>(null);

  const cambiarModo = (m: "tarjetas" | "lista") => {
    setModo(m);
    localStorage.setItem("wolf-vista-alumnos", m);
  };

  const total = useMemo(() => data?.clientes ?? [], [data]);
  const inactivo = (c: Cliente) => (diasDesde(c.ultimoEntreno) ?? 999) >= 7;

  const lista = useMemo(() => {
    const q = claveEjercicio(busqueda);
    const filtrados = total
      .filter((c) => {
        if (vistaReal === "mios") return c.esMio;
        if (vistaReal === "sin_rutina") return !c.rutina;
        if (vistaReal === "hoy") return Boolean(c.vinoHoy);
        if (vistaReal === "inactivos") return inactivo(c);
        return true;
      })
      .filter((c) => !q || claveEjercicio(c.name).includes(q) || (c.dni ?? "").includes(q) || claveEjercicio(c.rutina?.nombre ?? "").includes(q));
    const t = (f: string | null | undefined) => (f ? new Date(f).getTime() : 0);
    return [...filtrados].sort((a, b) => {
      if (orden === "actividad") return t(b.ultimoEntreno) - t(a.ultimoEntreno);
      if (orden === "sin_actividad") return t(a.ultimoEntreno) - t(b.ultimoEntreno);
      if (orden === "rutina_vieja") return (a.rutina ? t(a.rutina.updatedAt) : -1) - (b.rutina ? t(b.rutina.updatedAt) : -1);
      return a.name.localeCompare(b.name);
    });
  }, [total, busqueda, vistaReal, orden]);

  const visibles = lista.slice(0, mostrar);
  const mios = total.filter((c) => c.esMio);
  const entrenaronSemana = total.filter((c) => c.estaSemana > 0).length;

  const pestañas: { id: Vista; label: string; n: number }[] = [
    ...(esAdmin ? [] : [{ id: "mios" as const, label: "Mis alumnos", n: mios.length }]),
    { id: "hoy", label: "Vinieron hoy", n: total.filter((c) => c.vinoHoy).length },
    { id: "sin_rutina", label: "Sin rutina", n: total.filter((c) => !c.rutina).length },
    { id: "inactivos", label: "Sin entrenar +7 días", n: total.filter(inactivo).length },
    { id: "todos", label: "Todos", n: total.length },
  ];

  const alternar = (id: string) => setElegidos((e) => (e.includes(id) ? e.filter((x) => x !== id) : [...e, id]));
  const todosVisibles = lista.length > 0 && lista.every((c) => elegidos.includes(c.id));

  const asignar = async (plantillaId: string, nombre: string) => {
    setEligiendoPlantilla(false);
    setAsignando(true);
    setAviso(null);
    try {
      const res = await enviar<{ asignadaA: number }>(`/api/plantillas/${plantillaId}/asignar`, "POST", { clientes: elegidos });
      setAviso({ ok: true, texto: `“${nombre}” quedó asignada a ${res.asignadaA} ${res.asignadaA === 1 ? "cliente" : "clientes"}.` });
      setElegidos([]);
      await recargar();
    } catch (e) {
      setAviso({ ok: false, texto: (e as Error).message });
    } finally {
      setAsignando(false);
    }
  };

  return (
    <>
      <PageHeader
        titulo={esAdmin ? "Rutinas" : data ? `Hola, ${data.yo.name.split(" ")[0]}` : "Alumnos y rutinas"}
        descripcion="Armá la rutina de cada cliente o elegí varios y asignales una plantilla de una vez. También ves cómo viene entrenando cada uno."
        acciones={
          <Link
            href={plantillas}
            className="inline-flex items-center gap-2 rounded-xl bg-white/5 px-4 py-2.5 text-sm font-semibold text-neutral-200 ring-1 ring-white/10 transition hover:bg-white/10"
          >
            <LayoutTemplate size={16} /> Plantillas
          </Link>
        }
      />
      <MensajeError>{error}</MensajeError>
      {cargando && !data ? (
        <Cargando />
      ) : (
        <>
          <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard etiqueta={esAdmin ? "Clientes activos" : "Mis alumnos"} valor={esAdmin ? total.length : mios.length} icono={UserCheck} tono="verde" />
            <StatCard etiqueta="Vinieron hoy" valor={total.filter((c) => c.vinoHoy).length} icono={DoorOpen} tono="azul" />
            <StatCard etiqueta="Entrenaron esta semana" valor={entrenaronSemana} detalle="Marcaron ejercicios como hechos" icono={Activity} tono="rojo" />
            <StatCard etiqueta="Sin rutina armada" valor={total.filter((c) => !c.rutina).length} icono={ClipboardList} tono="amarillo" />
          </div>

          <div className="mb-3 flex flex-wrap gap-2">
            {pestañas.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  setVista(p.id);
                  setMostrar(POR_PAGINA);
                }}
                className={cx(
                  "rounded-full px-3 py-1.5 text-xs font-medium ring-1 transition",
                  vistaReal === p.id ? "bg-red-600 text-white ring-red-600" : "text-neutral-400 ring-white/10 hover:text-white"
                )}
              >
                {p.label} <span className="ml-1 opacity-60">{p.n}</span>
              </button>
            ))}
          </div>

          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:max-w-sm">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
              <input
                value={busqueda}
                onChange={(e) => {
                  setBusqueda(e.target.value);
                  setMostrar(POR_PAGINA);
                }}
                placeholder="Buscar por nombre, DNI o rutina"
                className={cx(claseInput, "pl-9")}
              />
            </div>
            <select value={orden} onChange={(e) => setOrden(e.target.value as Orden)} className={cx(claseInput, "sm:w-56")} aria-label="Ordenar">
              <option value="nombre">Ordenar por nombre</option>
              <option value="actividad">Entrenaron más reciente</option>
              <option value="sin_actividad">Más tiempo sin entrenar</option>
              <option value="rutina_vieja">Rutina más vieja primero</option>
            </select>
            <div className="flex gap-1 sm:ml-auto">
              <Boton
                tamano="sm"
                variante="secundario"
                onClick={() => setElegidos((e) => (todosVisibles ? e.filter((id) => !lista.some((c) => c.id === id)) : [...new Set([...e, ...lista.map((c) => c.id)])]))}
                title="Elegir todos los de la lista para asignarles una plantilla"
              >
                {todosVisibles ? <CheckSquare size={14} /> : <Square size={14} />} {todosVisibles ? "Quitar todos" : `Elegir ${lista.length}`}
              </Boton>
              <div className="flex rounded-xl bg-white/5 p-0.5 ring-1 ring-white/10">
                {(
                  [
                    { id: "tarjetas", icono: LayoutGrid, label: "Tarjetas" },
                    { id: "lista", icono: List, label: "Lista" },
                  ] as const
                ).map(({ id, icono: Icono, label }) => (
                  <button
                    key={id}
                    onClick={() => cambiarModo(id)}
                    title={label}
                    aria-pressed={modo === id}
                    className={cx("rounded-lg px-2.5 py-1.5 transition", modo === id ? "bg-red-600 text-white" : "text-neutral-400 hover:text-white")}
                  >
                    <Icono size={15} />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {aviso && (
            <p
              className={cx(
                "mb-4 rounded-xl border px-3 py-2 text-sm",
                aviso.ok ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300" : "border-red-500/20 bg-red-500/10 text-red-300"
              )}
            >
              {aviso.texto}
            </p>
          )}

          {lista.length === 0 ? (
            <Vacio
              titulo="No hay clientes para mostrar"
              descripcion={vistaReal === "mios" ? "Cuando armes una rutina a un cliente, queda como alumno tuyo. Mirá en “Todos”." : "Probá con otra búsqueda o filtro."}
            />
          ) : modo === "tarjetas" ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visibles.map((c) => (
                <TarjetaCliente
                  key={c.id}
                  c={c}
                  base={base}
                  elegido={elegidos.includes(c.id)}
                  onElegir={() => alternar(c.id)}
                  onProgreso={() => setViendoProgreso(c)}
                />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-white/5 bg-neutral-900/80">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/5 text-xs uppercase tracking-wider text-neutral-500">
                  <tr>
                    <th className="w-10 px-4 py-3" />
                    <th className="px-4 py-3 font-medium">Cliente</th>
                    <th className="px-4 py-3 font-medium">Rutina</th>
                    <th className="px-4 py-3 font-medium">Esta semana</th>
                    <th className="px-4 py-3 font-medium">Último entreno</th>
                    <th className="px-4 py-3 font-medium">Cuota</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {visibles.map((c) => {
                    const si = elegidos.includes(c.id);
                    return (
                      <tr key={c.id} className={cx("transition", si ? "bg-red-600/10" : "hover:bg-white/[0.02]")}>
                        <td className="px-4 py-2.5">
                          <input type="checkbox" checked={si} onChange={() => alternar(c.id)} className="h-4 w-4 accent-red-600" aria-label={`Elegir a ${c.name}`} />
                        </td>
                        <td className="px-4 py-2.5">
                          <p className="font-medium text-white">{c.name}</p>
                          <p className="text-xs tabular-nums text-neutral-500">
                            DNI {c.dni ?? "—"}
                            {c.vinoHoy ? ` · vino ${formatoHora(c.vinoHoy)}` : ""}
                          </p>
                        </td>
                        <td className="px-4 py-2.5 text-neutral-300">
                          {c.rutina ? (
                            <>
                              <p className="max-w-[14rem] truncate">{c.rutina.nombre}</p>
                              <p className="text-xs text-neutral-500">
                                {c.rutina._count.dias} {c.rutina._count.dias === 1 ? "día" : "días"} · {formatoFecha(c.rutina.updatedAt)}
                              </p>
                            </>
                          ) : (
                            <span className="text-neutral-600">Sin rutina</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5">
                          <BarraSemana hechos={c.estaSemana} meta={c.rutina?._count.dias ?? 0} />
                        </td>
                        <td className={cx("px-4 py-2.5 text-xs", inactivo(c) ? "text-amber-400" : "text-neutral-400")}>{textoUltimo(c.ultimoEntreno)}</td>
                        <td className="px-4 py-2.5">
                          <BadgeCuota estado={c.cuota.estado} diasRestantes={c.cuota.diasRestantes} />
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex justify-end gap-1">
                            <Boton tamano="sm" variante="fantasma" title="Ver progreso" onClick={() => setViendoProgreso(c)}>
                              <TrendingUp size={14} />
                            </Boton>
                            <Link
                              href={`${base}/${c.id}`}
                              className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-red-400 hover:bg-white/5 hover:text-red-300"
                            >
                              {c.rutina ? <ClipboardList size={14} /> : <Plus size={14} />} {c.rutina ? "Editar" : "Armar"}
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {lista.length > mostrar && (
            <div className="mt-6 flex justify-center">
              <Boton variante="secundario" onClick={() => setMostrar((m) => m + POR_PAGINA)}>
                Mostrar más ({lista.length - mostrar} restantes)
              </Boton>
            </div>
          )}

          {/* Barra de acciones cuando hay clientes elegidos */}
          {elegidos.length > 0 && <div className="h-20" />}
          {elegidos.length > 0 && (
            <div className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4 lg:pl-64">
              <div className="animate-aparecer flex w-full max-w-xl items-center gap-3 rounded-2xl border border-red-500/30 bg-neutral-900/95 p-3 shadow-2xl shadow-black/50 backdrop-blur">
                <span className="flex h-9 min-w-9 items-center justify-center rounded-full bg-red-600 px-2 text-sm font-bold text-white">{elegidos.length}</span>
                <span className="flex-1 text-sm text-neutral-300">{elegidos.length === 1 ? "cliente elegido" : "clientes elegidos"}</span>
                <Boton onClick={() => setEligiendoPlantilla(true)} cargando={asignando}>
                  <LayoutTemplate size={16} /> Asignar plantilla
                </Boton>
                <Boton variante="fantasma" onClick={() => setElegidos([])} aria-label="Quitar selección">
                  <X size={16} />
                </Boton>
              </div>
            </div>
          )}
        </>
      )}

      {eligiendoPlantilla && (
        <ElegirPlantilla
          titulo={`Asignar plantilla a ${elegidos.length} ${elegidos.length === 1 ? "cliente" : "clientes"}`}
          descripcion="Tocá la plantilla que les querés dar. La rutina que tenía cada uno queda en su historial."
          onCerrar={() => setEligiendoPlantilla(false)}
          onElegir={asignar}
        />
      )}
      {viendoProgreso && <ModalProgreso cliente={viendoProgreso} onCerrar={() => setViendoProgreso(null)} />}
    </>
  );
}

function TarjetaCliente({ c, base, elegido, onElegir, onProgreso }: { c: Cliente; base: string; elegido: boolean; onElegir: () => void; onProgreso: () => void }) {
  return (
    <div
      className={cx(
        "group relative flex flex-col rounded-2xl border bg-neutral-900/80 p-5 transition hover:-translate-y-0.5",
        elegido ? "border-red-500/60 ring-1 ring-red-500/40" : "border-white/5 hover:border-red-500/30"
      )}
    >
      <div className="flex items-start gap-3">
        <input type="checkbox" checked={elegido} onChange={onElegir} className="mt-1 h-4 w-4 shrink-0 accent-red-600" aria-label={`Elegir a ${c.name}`} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-white">{c.name}</p>
          <p className="text-xs tabular-nums text-neutral-500">DNI {c.dni ?? "—"}</p>
        </div>
        <BadgeCuota estado={c.cuota.estado} diasRestantes={c.cuota.diasRestantes} />
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {c.vinoHoy && <Badge tono="azul">Vino hoy {formatoHora(c.vinoHoy)}</Badge>}
        {c.entrenador && !c.esMio && <Badge>Con {c.entrenador}</Badge>}
        {c.rutina?.origen && <Badge tono="verde">Plantilla</Badge>}
        {c.rutina?.propia && !c.rutina.origen && <Badge tono="amarillo">Rutina propia</Badge>}
      </div>

      <button onClick={onProgreso} className="mt-4 rounded-xl bg-white/[0.03] p-3 text-left transition hover:bg-white/[0.06]" title="Ver progreso">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="text-neutral-400">Esta semana</span>
          <span className={cx((c.ultimoEntreno ? (diasDesde(c.ultimoEntreno) ?? 0) >= 7 : true) ? "text-amber-400" : "text-neutral-500")}>{textoUltimo(c.ultimoEntreno)}</span>
        </div>
        <BarraSemana hechos={c.estaSemana} meta={c.rutina?._count.dias ?? 0} />
      </button>

      <Link href={`${base}/${c.id}`} className="mt-4 flex items-center justify-between border-t border-white/5 pt-4 text-sm">
        {c.rutina ? (
          <span className="min-w-0 text-neutral-300">
            <span className="block truncate">{c.rutina.nombre}</span>
            <span className="block text-xs text-neutral-500">
              {c.rutina._count.dias} {c.rutina._count.dias === 1 ? "día" : "días"} · actualizada {formatoFecha(c.rutina.updatedAt)}
            </span>
          </span>
        ) : (
          <span className="text-neutral-500">Sin rutina</span>
        )}
        <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-red-400 group-hover:text-red-300">
          {c.rutina ? <ClipboardList size={14} /> : <Plus size={14} />} {c.rutina ? "Editar" : "Armar"}
        </span>
      </Link>
    </div>
  );
}

/** Días entrenados en la semana contra los días de la rutina (si no tiene rutina, meta de 3). */
function BarraSemana({ hechos, meta }: { hechos: number; meta: number }) {
  const objetivo = meta || 3;
  return (
    <div className="flex items-center gap-2">
      <div className="flex flex-1 gap-1">
        {Array.from({ length: Math.max(objetivo, hechos) }, (_, i) => (
          <span key={i} className={cx("h-1.5 flex-1 rounded-full", i < hechos ? (hechos >= objetivo ? "bg-emerald-500" : "bg-red-500") : "bg-white/10")} />
        ))}
      </div>
      <span className="w-10 text-right text-xs tabular-nums text-neutral-400">
        {hechos}/{objetivo}
      </span>
    </div>
  );
}

function ModalProgreso({ cliente, onCerrar }: { cliente: Cliente; onCerrar: () => void }) {
  const { data, cargando, error } = useApi<DatosProgreso>(`/api/trainer/progreso/${cliente.id}`);
  return (
    <Modal abierto onCerrar={onCerrar} titulo={`Progreso de ${cliente.name}`} descripcion={cliente.rutina ? `Rutina: ${cliente.rutina.nombre}` : "Sin rutina asignada"} ancho="max-w-5xl">
      <MensajeError>{error}</MensajeError>
      {cargando && !data ? <Cargando /> : data && <ProgresoVista datos={data} propio={false} />}
    </Modal>
  );
}
