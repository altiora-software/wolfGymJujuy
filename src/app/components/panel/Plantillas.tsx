"use client";
// Plantillas de rutina: rutinas modelo que no son de ningún cliente.
// Entrenadores y admin las crean y asignan; los clientes eligen una y se la cargan.

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Copy, Eye, LayoutTemplate, Moon, Pencil, Plus, Search, Trash2, Users } from "lucide-react";
import { Badge, Boton, Cargando, MensajeError, Modal, PageHeader, Vacio, claseInput, cx } from "./ui";
import { enviar, useApi } from "./useApi";
import AsignarPlantilla, { NOMBRE_NIVEL, type PlantillaResumen } from "./AsignarPlantilla";
import VistaRutinaDia, { type EjercicioVista } from "./VistaRutinaDia";
import { iconoGrupo } from "./MediaEjercicio";
import { GRUPOS, claveEjercicio } from "@/lib/ejercicios";
import { DIAS_SEMANA, ORDEN_SEMANA, formatoFecha } from "@/lib/membresia";

type Respuesta = { yo: { role: "ADMIN" | "TRAINER" | "USER" }; actual: string | null; plantillas: PlantillaResumen[] };

const NIVELES = [
  { id: "todos", label: "Todos los niveles" },
  { id: "principiante", label: "Principiante" },
  { id: "intermedio", label: "Intermedio" },
  { id: "avanzado", label: "Avanzado" },
];

/** `base` es la ruta del editor de plantillas; sin `base`, es la vista del cliente para elegir una. */
export default function Plantillas({ base }: { base?: string }) {
  const gestion = Boolean(base);
  const { data, cargando, error, recargar } = useApi<Respuesta>("/api/plantillas");
  const [busqueda, setBusqueda] = useState("");
  const [nivel, setNivel] = useState("todos");
  const [grupo, setGrupo] = useState<string | null>(null);
  const [asignando, setAsignando] = useState<PlantillaResumen | null>(null);
  const [borrando, setBorrando] = useState<PlantillaResumen | null>(null);
  const [viendo, setViendo] = useState<PlantillaResumen | null>(null);
  const [duplicando, setDuplicando] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const lista = useMemo(() => {
    const q = claveEjercicio(busqueda);
    return (data?.plantillas ?? []).filter(
      (p) =>
        (nivel === "todos" || p.nivel === nivel) &&
        (!grupo || p.grupos.includes(grupo)) &&
        (!q || claveEjercicio(`${p.nombre} ${p.objetivo ?? ""} ${p.dias.map((d) => d.titulo ?? "").join(" ")}`).includes(q))
    );
  }, [data, busqueda, nivel, grupo]);

  const gruposUsados = Object.entries(GRUPOS).filter(([g]) => (data?.plantillas ?? []).some((p) => p.grupos.includes(g)));

  const duplicar = async (p: PlantillaResumen) => {
    setDuplicando(p.id);
    try {
      const { rutina } = await fetch(`/api/plantillas/${p.id}`, { cache: "no-store" }).then((r) => r.json());
      await enviar("/api/plantillas/nueva", "PUT", {
        nombre: `${rutina.nombre} (copia)`,
        objetivo: rutina.objetivo,
        nivel: rutina.nivel ?? "",
        publica: rutina.publica,
        dias: rutina.dias,
      });
      await recargar();
    } catch (e) {
      setAviso((e as Error).message);
    } finally {
      setDuplicando(null);
    }
  };

  return (
    <>
      <PageHeader
        titulo={gestion ? "Plantillas de rutina" : "Rutinas del gym"}
        descripcion={
          gestion
            ? "Rutinas modelo que no son de ningún cliente. Asignalas a varios de una vez o dejalas públicas para que cada cliente se cargue la que necesite."
            : "Rutinas armadas por los entrenadores de Wolf Gym. Mirá cada una y, si te sirve, cargala como tu rutina."
        }
        acciones={
          gestion && (
            <Link href={`${base}/nueva`} className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500">
              <Plus size={16} /> Nueva plantilla
            </Link>
          )
        }
      />

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-xs">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
          <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar por nombre, objetivo o músculo" className={cx(claseInput, "pl-9")} />
        </div>
        <div className="flex flex-wrap gap-2">
          {NIVELES.map((n) => (
            <button
              key={n.id}
              onClick={() => setNivel(n.id)}
              className={cx("rounded-full px-3 py-1.5 text-xs font-medium ring-1 transition", nivel === n.id ? "bg-red-600 text-white ring-red-600" : "text-neutral-400 ring-white/10 hover:text-white")}
            >
              {n.label}
            </button>
          ))}
        </div>
      </div>
      {gruposUsados.length > 1 && (
        <div className="mb-6 flex flex-wrap gap-1.5">
          {gruposUsados.map(([g, label]) => {
            const Icono = iconoGrupo(g);
            return (
              <button
                key={g}
                onClick={() => setGrupo(grupo === g ? null : g)}
                className={cx(
                  "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium ring-1 transition",
                  grupo === g ? "bg-white text-neutral-900 ring-white" : "text-neutral-400 ring-white/10 hover:text-white"
                )}
              >
                <Icono size={12} /> {label}
              </button>
            );
          })}
        </div>
      )}

      <div className="mb-4 space-y-2">
        <MensajeError>{error}</MensajeError>
        <MensajeError>{aviso}</MensajeError>
      </div>

      {cargando && !data ? (
        <Cargando />
      ) : lista.length === 0 ? (
        <Vacio
          titulo={data?.plantillas.length ? "No hay rutinas con ese filtro" : gestion ? "Todavía no hay plantillas" : "Todavía no hay rutinas del gym"}
          descripcion={
            data?.plantillas.length
              ? "Probá con otra búsqueda."
              : gestion
              ? "Creá la primera: por ejemplo “Full body principiante” o “Hipertrofia 4 días”."
              : "Mientras tanto podés armar tu propia rutina o pedírsela a un entrenador."
          }
          accion={
            !data?.plantillas.length &&
            gestion && (
              <Link href={`${base}/nueva`} className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-500">
                <Plus size={16} /> Nueva plantilla
              </Link>
            )
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {lista.map((p, i) => {
            const esActual = data?.actual === p.id;
            return (
              <article
                key={p.id}
                className={cx(
                  "animate-aparecer flex flex-col rounded-2xl border bg-neutral-900/80 p-5 transition hover:-translate-y-0.5",
                  esActual ? "border-emerald-500/40" : "border-white/5 hover:border-red-500/30"
                )}
                style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate text-lg font-bold text-white">{p.nombre}</h3>
                    {p.objetivo && <p className="truncate text-sm text-neutral-400">{p.objetivo}</p>}
                  </div>
                  <LayoutTemplate size={20} className="shrink-0 text-red-500" />
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {p.nivel && <Badge tono="azul">{NOMBRE_NIVEL[p.nivel] ?? p.nivel}</Badge>}
                  <Badge>
                    {p.dias.length} {p.dias.length === 1 ? "día" : "días"} · {p.ejercicios} ejercicios
                  </Badge>
                  {gestion && !p.publica && <Badge tono="amarillo">Solo entrenadores</Badge>}
                  {esActual && <Badge tono="verde">Tu rutina actual</Badge>}
                </div>

                {/* Semana: qué días se entrena */}
                <div className="mt-4 grid grid-cols-7 gap-1">
                  {ORDEN_SEMANA.map((d) => {
                    const dia = p.dias.find((x) => x.diaSemana === d);
                    return (
                      <div
                        key={d}
                        title={dia ? `${DIAS_SEMANA[d]}${dia.titulo ? `: ${dia.titulo}` : ""}` : `${DIAS_SEMANA[d]}: descanso`}
                        className={cx("rounded-lg py-1.5 text-center text-[11px] font-semibold", dia ? "bg-red-600/15 text-red-300" : "bg-white/[0.03] text-neutral-600")}
                      >
                        {DIAS_SEMANA[d].charAt(0)}
                      </div>
                    );
                  })}
                </div>
                {p.dias.some((d) => d.titulo) && (
                  <p className="mt-2 line-clamp-2 text-xs text-neutral-500">
                    {p.dias
                      .filter((d) => d.titulo)
                      .map((d) => d.titulo)
                      .join(" · ")}
                  </p>
                )}

                {p.grupos.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5 text-neutral-400">
                    {p.grupos.map((g) => {
                      const Icono = iconoGrupo(g);
                      return (
                        <span key={g} title={GRUPOS[g as keyof typeof GRUPOS] ?? g} className="rounded-lg bg-white/5 p-1.5">
                          <Icono size={14} />
                        </span>
                      );
                    })}
                  </div>
                )}

                <div className="mt-auto pt-4">
                  <p className="mb-3 border-t border-white/5 pt-3 text-xs text-neutral-500">
                    {gestion
                      ? `${p.enUso ? `La usan ${p.enUso} ${p.enUso === 1 ? "cliente" : "clientes"}` : "Nadie la usa todavía"} · ${p.entrenador ? `de ${p.entrenador.name} · ` : ""}actualizada ${formatoFecha(p.updatedAt)}`
                      : `${p.entrenador ? `Armada por ${p.entrenador.name}` : "Armada por Wolf Gym"}${p.enUso ? ` · la usan ${p.enUso} ${p.enUso === 1 ? "persona" : "personas"}` : ""}`}
                  </p>
                  {gestion ? (
                    <div className="flex flex-wrap gap-1.5">
                      <Boton tamano="sm" onClick={() => setAsignando(p)}>
                        <Users size={14} /> Asignar
                      </Boton>
                      <Link
                        href={`${base}/${p.id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 px-3 py-1.5 text-xs font-semibold text-neutral-200 ring-1 ring-white/10 transition hover:bg-white/10"
                      >
                        <Pencil size={14} /> Editar
                      </Link>
                      <Boton tamano="sm" variante="fantasma" title="Ver" onClick={() => setViendo(p)}>
                        <Eye size={14} />
                      </Boton>
                      <Boton tamano="sm" variante="fantasma" title="Duplicar" cargando={duplicando === p.id} onClick={() => duplicar(p)}>
                        <Copy size={14} />
                      </Boton>
                      <Boton tamano="sm" variante="fantasma" title="Eliminar" onClick={() => setBorrando(p)}>
                        <Trash2 size={14} />
                      </Boton>
                    </div>
                  ) : (
                    <Boton className="w-full" variante={esActual ? "secundario" : "primario"} onClick={() => setViendo(p)}>
                      <Eye size={16} /> {esActual ? "Ver rutina" : "Ver y usar"}
                    </Boton>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {asignando && <AsignarPlantilla plantilla={asignando} onCerrar={() => setAsignando(null)} onHecho={() => recargar()} />}
      {viendo && <VerPlantilla plantilla={viendo} usar={!gestion} esActual={data?.actual === viendo.id} onCerrar={() => setViendo(null)} />}
      {borrando && (
        <BorrarPlantilla
          plantilla={borrando}
          onCerrar={() => setBorrando(null)}
          onBorrada={() => {
            setBorrando(null);
            recargar();
          }}
        />
      )}
    </>
  );
}

type RutinaCompleta = {
  id: string;
  nombre: string;
  objetivo: string | null;
  dias: { diaSemana: number; titulo: string | null; ejercicios: EjercicioVista[] }[];
};

/** Vista previa de una plantilla, día por día. El cliente la puede cargar como su rutina. */
function VerPlantilla({ plantilla, usar, esActual, onCerrar }: { plantilla: PlantillaResumen; usar: boolean; esActual: boolean; onCerrar: () => void }) {
  const router = useRouter();
  const { data, cargando, error } = useApi<{ rutina: RutinaCompleta }>(`/api/plantillas/${plantilla.id}`);
  const [dia, setDia] = useState<number | null>(null);
  const [confirmar, setConfirmar] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorUso, setErrorUso] = useState<string | null>(null);

  const rutina = data?.rutina;
  const diaVisto = dia ?? rutina?.dias[0]?.diaSemana ?? null;
  const delDia = rutina?.dias.find((d) => d.diaSemana === diaVisto);

  const cargar = async () => {
    setGuardando(true);
    setErrorUso(null);
    try {
      await enviar(`/api/plantillas/${plantilla.id}/usar`, "POST");
      router.push("/dashboard/user");
    } catch (e) {
      setErrorUso((e as Error).message);
      setGuardando(false);
    }
  };

  return (
    <Modal abierto onCerrar={onCerrar} titulo={plantilla.nombre} descripcion={plantilla.objetivo ?? undefined} ancho="max-w-2xl">
      <MensajeError>{error}</MensajeError>
      {cargando && !rutina ? (
        <Cargando />
      ) : rutina ? (
        <>
          <div className="mb-4 grid grid-cols-7 gap-1.5">
            {ORDEN_SEMANA.map((d) => {
              const tiene = rutina.dias.some((x) => x.diaSemana === d);
              return (
                <button
                  key={d}
                  onClick={() => setDia(d)}
                  className={cx(
                    "rounded-xl py-2 text-xs font-semibold ring-1 transition",
                    diaVisto === d ? "bg-red-600 text-white ring-red-600" : tiene ? "text-neutral-200 ring-white/10 hover:bg-white/5" : "text-neutral-600 ring-white/5"
                  )}
                >
                  {DIAS_SEMANA[d].slice(0, 3)}
                </button>
              );
            })}
          </div>
          {delDia?.titulo && <p className="mb-3 text-sm text-neutral-400">{delDia.titulo}</p>}
          <div className="max-h-[45vh] overflow-y-auto pr-1">
            {delDia ? (
              <VistaRutinaDia key={diaVisto} ejercicios={delDia.ejercicios} />
            ) : (
              <div className="flex items-center gap-3 rounded-xl bg-white/[0.03] p-4 text-sm text-neutral-400">
                <Moon size={18} /> Día de descanso.
              </div>
            )}
          </div>

          {usar && (
            <div className="mt-5 border-t border-white/5 pt-4">
              <MensajeError>{errorUso}</MensajeError>
              {esActual ? (
                <p className="flex items-center gap-2 text-sm text-emerald-400">
                  <CheckCircle2 size={16} /> Es tu rutina actual.
                </p>
              ) : confirmar ? (
                <div className="space-y-3">
                  <p className="text-sm text-neutral-300">Va a reemplazar tu rutina actual (la anterior queda guardada en tu historial). ¿Seguimos?</p>
                  <div className="flex justify-end gap-2">
                    <Boton variante="secundario" onClick={() => setConfirmar(false)}>
                      Cancelar
                    </Boton>
                    <Boton onClick={cargar} cargando={guardando}>
                      <CheckCircle2 size={16} /> Sí, usar esta rutina
                    </Boton>
                  </div>
                </div>
              ) : (
                <div className="flex justify-end">
                  <Boton onClick={() => setConfirmar(true)}>
                    <CheckCircle2 size={16} /> Usar esta rutina
                  </Boton>
                </div>
              )}
            </div>
          )}
        </>
      ) : null}
    </Modal>
  );
}

function BorrarPlantilla({ plantilla, onCerrar, onBorrada }: { plantilla: PlantillaResumen; onCerrar: () => void; onBorrada: () => void }) {
  const [borrando, setBorrando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const borrar = async () => {
    setBorrando(true);
    try {
      await enviar(`/api/plantillas/${plantilla.id}`, "DELETE");
      onBorrada();
    } catch (e) {
      setError((e as Error).message);
      setBorrando(false);
    }
  };
  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo={`¿Eliminar “${plantilla.nombre}”?`}
      descripcion={
        plantilla.enUso
          ? `La usan ${plantilla.enUso} ${plantilla.enUso === 1 ? "cliente" : "clientes"}: ellos conservan su rutina, solo se borra la plantilla.`
          : "Se borra la plantilla. No afecta a ningún cliente."
      }
    >
      <MensajeError>{error}</MensajeError>
      <div className="flex justify-end gap-2 pt-2">
        <Boton variante="secundario" onClick={onCerrar}>
          Cancelar
        </Boton>
        <Boton variante="peligro" cargando={borrando} onClick={borrar}>
          <Trash2 size={14} /> Eliminar
        </Boton>
      </div>
    </Modal>
  );
}

