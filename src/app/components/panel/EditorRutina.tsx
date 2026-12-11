"use client";
// Editor de rutina semanal. Lo usan los entrenadores (para un alumno o una plantilla del gym) y el propio cliente (rutina libre).

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowUp, Check, Copy, LayoutTemplate, LibraryBig, Plus, Search, Trash2, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import AsignarPlantilla, { ElegirPlantilla } from "./AsignarPlantilla";
import { Boton, Campo, Card, Cargando, MensajeError, Modal, PageHeader, Vacio, claseInput, cx } from "./ui";
import { enviar, useApi } from "./useApi";
import { MiniaturaEjercicio, iconoGrupo } from "./MediaEjercicio";
import { DIAS_SEMANA, ORDEN_SEMANA, formatoFecha } from "@/lib/membresia";
import { GRUPOS, claveEjercicio } from "@/lib/ejercicios";

type EjercicioForm = { nombre: string; series: string; repeticiones: string; peso: string; descanso: string; notas: string };
type DiaForm = { diaSemana: number; titulo: string; ejercicios: EjercicioForm[] };

type RutinaApi = {
  id: string;
  nombre: string;
  objetivo: string | null;
  updatedAt: string;
  propia?: boolean;
  nivel?: string | null;
  publica?: boolean;
  entrenador: { name: string } | null;
  dias: {
    diaSemana: number;
    titulo: string | null;
    ejercicios: { nombre: string; series: number | null; repeticiones: string | null; peso: string | null; descanso: string | null; notas: string | null }[];
  }[];
};

type Respuesta = { cliente?: { id: string; name: string; dni: string | null }; rutina: RutinaApi | null };

export type EjercicioCatalogo = {
  id: string;
  nombre: string;
  grupo: string;
  imagen: string | null;
  imagenFin?: string | null;
  videoUrl: string | null;
  descripcion: string | null;
};

const ordenar = (ds: DiaForm[]) => [...ds].sort((a, b) => ORDEN_SEMANA.indexOf(a.diaSemana) - ORDEN_SEMANA.indexOf(b.diaSemana));

const ejercicioVacio = (): EjercicioForm => ({ nombre: "", series: "4", repeticiones: "10", peso: "", descanso: "60s", notas: "" });
const diaVacio = (diaSemana: number): DiaForm => ({ diaSemana, titulo: "", ejercicios: [ejercicioVacio()] });

export default function EditorRutina({
  endpoint,
  volver,
  propia = false,
  plantilla,
}: {
  /** GET devuelve { cliente, rutina } y PUT guarda la rutina */
  endpoint: string;
  volver: { href: string; label: string };
  /** true cuando el cliente arma su propia rutina */
  propia?: boolean;
  /** Plantilla del gym (sin cliente): `base` es la ruta de las plantillas, para ir a la recién creada */
  plantilla?: { base: string };
}) {
  const router = useRouter();
  const [nivel, setNivel] = useState("");
  const [publica, setPublica] = useState(true);
  const [asignando, setAsignando] = useState(false);
  const [eligiendoPlantilla, setEligiendoPlantilla] = useState(false);
  const { data, cargando, error, recargar } = useApi<Respuesta>(endpoint);
  const { data: datosCatalogo } = useApi<{ ejercicios: EjercicioCatalogo[] }>("/api/ejercicios");
  const catalogo = useMemo(() => datosCatalogo?.ejercicios ?? [], [datosCatalogo]);
  const porClave = useMemo(() => new Map(catalogo.map((e) => [claveEjercicio(e.nombre), e])), [catalogo]);
  const [eligiendo, setEligiendo] = useState(false);
  const [tambienA, setTambienA] = useState<string[]>([]);
  const [aviso, setAviso] = useState<string | null>(null);

  const [nombre, setNombre] = useState("");
  const [objetivo, setObjetivo] = useState("");
  const [dias, setDias] = useState<DiaForm[]>([]);
  const [diaActivo, setDiaActivo] = useState<number | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const [guardado, setGuardado] = useState(false);

  // Cuando llegan datos nuevos del servidor, cargamos la rutina en el formulario
  // (se ajusta el estado durante el render, como recomienda React, sin useEffect)
  const [datosCargados, setDatosCargados] = useState<Respuesta | null>(null);
  if (data && data !== datosCargados) {
    setDatosCargados(data);
    cargarEnFormulario(data.rutina);
  }

  // Pasa una rutina (la guardada o una plantilla elegida) al formulario
  function cargarEnFormulario(r: RutinaApi | null) {
    setNombre(r?.nombre ?? (propia ? "Mi rutina" : plantilla ? "" : "Rutina de fuerza"));
    setObjetivo(r?.objetivo ?? "");
    setNivel(r?.nivel ?? "");
    setPublica(r?.publica ?? true);
    const ds: DiaForm[] = (r?.dias ?? []).map((d) => ({
      diaSemana: d.diaSemana,
      titulo: d.titulo ?? "",
      ejercicios: d.ejercicios.map((e) => ({
        nombre: e.nombre,
        series: e.series?.toString() ?? "",
        repeticiones: e.repeticiones ?? "",
        peso: e.peso ?? "",
        descanso: e.descanso ?? "",
        notas: e.notas ?? "",
      })),
    }));
    setDias(ds);
    setDiaActivo(ds.length ? ordenar(ds)[0].diaSemana : null);
  }

  const usarPlantilla = async (id: string) => {
    setEligiendoPlantilla(false);
    try {
      const res = await fetch(`/api/plantillas/${id}`, { cache: "no-store" }).then((r) => r.json());
      if (res.rutina) {
        cargarEnFormulario(res.rutina);
        setGuardado(false);
        setAviso("Plantilla cargada. Ajustala si hace falta y tocá Guardar.");
      }
    } catch {
      setErrorForm("No se pudo cargar la plantilla.");
    }
  };

  const alternarDia = (d: number) => {
    setGuardado(false);
    if (dias.some((x) => x.diaSemana === d)) {
      if (diaActivo === d) {
        setDiaActivo(d);
        return;
      }
      setDiaActivo(d);
    } else {
      setDias((prev) => ordenar([...prev, diaVacio(d)]));
      setDiaActivo(d);
    }
  };

  const quitarDia = (d: number) => {
    const restantes = dias.filter((x) => x.diaSemana !== d);
    setDias(restantes);
    setDiaActivo(restantes.length ? ordenar(restantes)[0].diaSemana : null);
  };

  const actualizarDia = (d: number, cambio: (dia: DiaForm) => DiaForm) => {
    setGuardado(false);
    setDias((prev) => prev.map((x) => (x.diaSemana === d ? cambio(x) : x)));
  };

  const copiarDia = (desde: number, hacia: number) => {
    const origen = dias.find((x) => x.diaSemana === desde);
    if (!origen) return;
    const copia: DiaForm = { ...origen, diaSemana: hacia, ejercicios: origen.ejercicios.map((e) => ({ ...e })) };
    setDias((prev) => ordenar([...prev.filter((x) => x.diaSemana !== hacia), copia]));
    setDiaActivo(hacia);
  };

  const guardar = async () => {
    setGuardando(true);
    setErrorForm(null);
    setAviso(null);
    try {
      const res = await enviar<{ asignadaA?: number; id?: string }>(endpoint, "PUT", {
        tambienA: propia || plantilla ? undefined : tambienA,
        nombre,
        objetivo,
        ...(plantilla ? { nivel, publica } : {}),
        dias: ordenar(dias).map((d) => ({
          diaSemana: d.diaSemana,
          titulo: d.titulo,
          ejercicios: d.ejercicios.filter((e) => e.nombre.trim()),
        })),
      });
      setGuardado(true);
      // Plantilla recién creada: pasamos a su página para seguir editándola
      if (plantilla && endpoint.endsWith("/nueva") && res.id) {
        router.replace(`${plantilla.base}/${res.id}`);
        return;
      }
      if (res.asignadaA) {
        setAviso(`Rutina guardada y asignada también a ${res.asignadaA} ${res.asignadaA === 1 ? "cliente" : "clientes"}.`);
        setTambienA([]);
      }
      await recargar();
    } catch (e) {
      setErrorForm((e as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  const dia = dias.find((d) => d.diaSemana === diaActivo);
  const diasLibres = ORDEN_SEMANA.filter((d) => !dias.some((x) => x.diaSemana === d));

  if (cargando && !data) return <Cargando />;
  if (error || !data) return <MensajeError>{error ?? "No se encontró la rutina."}</MensajeError>;

  return (
    <>
      <Link href={volver.href} className="mb-4 inline-flex items-center gap-1 text-sm text-neutral-400 hover:text-white">
        <ArrowLeft size={16} /> {volver.label}
      </Link>
      <PageHeader
        titulo={plantilla ? (data.rutina ? `Plantilla: ${data.rutina.nombre}` : "Nueva rutina del gym") : propia ? "Armá tu rutina" : `Rutina de ${data.cliente?.name ?? ""}`}
        descripcion={
          plantilla
            ? "Una rutina modelo, sin cliente. Después la asignás a quien la necesite, y si es pública cada cliente se la puede cargar solo."
            : propia
            ? data.rutina
              ? `Última actualización ${formatoFecha(data.rutina.updatedAt)}${
                  data.rutina.entrenador && !data.rutina.propia ? ` por ${data.rutina.entrenador.name}. Si la cambiás, pasa a ser tu rutina propia` : ""
                }. Elegí los días que entrenás y los ejercicios del catálogo, con su imagen y video.`
              : "Elegí los días que entrenás y cargá tus ejercicios. Los del catálogo vienen con imagen y video para ver la técnica."
            : data.rutina
            ? `Última actualización ${formatoFecha(data.rutina.updatedAt)}${
                data.rutina.propia ? " (armada por el alumno)" : data.rutina.entrenador ? ` por ${data.rutina.entrenador.name}` : ""
              }. Al guardar, la anterior queda en el historial.`
            : "Todavía no tiene rutina. Elegí los días que entrena y cargá los ejercicios."
        }
        acciones={
          <>
            {!plantilla && (
              <Boton variante="secundario" onClick={() => setEligiendoPlantilla(true)}>
                <LayoutTemplate size={16} /> {propia ? "Partir de una rutina del gym" : "Usar una plantilla"}
              </Boton>
            )}
            {plantilla && data.rutina && (
              <Boton variante="secundario" onClick={() => setAsignando(true)}>
                <Users size={16} /> Asignar a clientes
              </Boton>
            )}
            <Boton onClick={guardar} cargando={guardando} disabled={!dias.length}>
              <Check size={16} /> {guardado ? "Guardada" : "Guardar rutina"}
            </Boton>
          </>
        }
      />

      <div className="space-y-6">
        <Card>
          <div className="grid gap-4 md:grid-cols-2">
            <Campo etiqueta="Nombre de la rutina">
              <input value={nombre} onChange={(e) => { setNombre(e.target.value); setGuardado(false); }} className={claseInput} />
            </Campo>
            <Campo etiqueta="Objetivo (opcional)">
              <input value={objetivo} onChange={(e) => { setObjetivo(e.target.value); setGuardado(false); }} className={claseInput} placeholder="Ej: hipertrofia, bajar de peso, fuerza..." />
            </Campo>
            {plantilla && (
              <>
                <Campo etiqueta="Nivel">
                  <select value={nivel} onChange={(e) => { setNivel(e.target.value); setGuardado(false); }} className={claseInput}>
                    <option value="">Para todos</option>
                    <option value="principiante">Principiante</option>
                    <option value="intermedio">Intermedio</option>
                    <option value="avanzado">Avanzado</option>
                  </select>
                </Campo>
                <label className="flex items-center gap-3 self-end rounded-xl bg-white/5 px-3 py-2.5 text-sm">
                  <input type="checkbox" checked={publica} onChange={(e) => { setPublica(e.target.checked); setGuardado(false); }} className="h-4 w-4 accent-red-600" />
                  Los clientes la ven y se la pueden cargar
                </label>
              </>
            )}
          </div>
        </Card>

        <div>
          <p className="mb-3 text-sm font-medium text-neutral-300">Días de entrenamiento</p>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
            {ORDEN_SEMANA.map((d) => {
              const cargado = dias.find((x) => x.diaSemana === d);
              return (
                <button
                  key={d}
                  onClick={() => alternarDia(d)}
                  className={cx(
                    "rounded-xl px-2 py-3 text-center text-sm font-semibold ring-1 transition",
                    diaActivo === d
                      ? "bg-red-600 text-white ring-red-600"
                      : cargado
                      ? "bg-red-600/10 text-red-300 ring-red-500/30 hover:bg-red-600/20"
                      : "text-neutral-500 ring-white/10 hover:text-white"
                  )}
                >
                  {DIAS_SEMANA[d].slice(0, 3)}
                  <span className="block text-[11px] font-normal opacity-70">{cargado ? `${cargado.ejercicios.length} ej.` : "Descanso"}</span>
                </button>
              );
            })}
          </div>
        </div>

        {!dia ? (
          <Vacio titulo="Elegí un día para cargar ejercicios" descripcion="Los días sin ejercicios se muestran como descanso." />
        ) : (
          <Card
            titulo={DIAS_SEMANA[dia.diaSemana]}
            accion={
              <div className="flex flex-wrap items-center gap-2">
                {diasLibres.length > 0 && (
                  <select
                    value=""
                    onChange={(e) => e.target.value && copiarDia(dia.diaSemana, Number(e.target.value))}
                    className="rounded-lg border border-white/10 bg-neutral-950 px-2 py-1.5 text-xs text-neutral-300"
                    aria-label="Copiar a otro día"
                  >
                    <option value="">Copiar a...</option>
                    {diasLibres.map((d) => (
                      <option key={d} value={d}>
                        {DIAS_SEMANA[d]}
                      </option>
                    ))}
                  </select>
                )}
                <Boton tamano="sm" variante="peligro" onClick={() => quitarDia(dia.diaSemana)}>
                  <Trash2 size={14} /> Quitar día
                </Boton>
              </div>
            }
          >
            <Campo etiqueta="Grupo muscular o enfoque del día">
              <input
                value={dia.titulo}
                onChange={(e) => actualizarDia(dia.diaSemana, (x) => ({ ...x, titulo: e.target.value }))}
                className={claseInput}
                placeholder="Ej: Pecho y tríceps"
              />
            </Campo>

            <datalist id="ejercicios-catalogo">
              {catalogo.map((e) => (
                <option key={e.id} value={e.nombre}>
                  {GRUPOS[e.grupo as keyof typeof GRUPOS] ?? ""}
                </option>
              ))}
            </datalist>

            <div className="mt-5 space-y-3">
              {dia.ejercicios.map((ej, i) => {
                const setEj = (k: keyof EjercicioForm, v: string) =>
                  actualizarDia(dia.diaSemana, (x) => ({ ...x, ejercicios: x.ejercicios.map((e, j) => (j === i ? { ...e, [k]: v } : e)) }));
                const mover = (delta: number) =>
                  actualizarDia(dia.diaSemana, (x) => {
                    const arr = [...x.ejercicios];
                    const destino = i + delta;
                    if (destino < 0 || destino >= arr.length) return x;
                    [arr[i], arr[destino]] = [arr[destino], arr[i]];
                    return { ...x, ejercicios: arr };
                  });
                return (
                  <div key={i} className="rounded-xl border border-white/5 bg-neutral-950/50 p-3 sm:p-4">
                    <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                      <div className="relative shrink-0" title={porClave.has(claveEjercicio(ej.nombre)) ? "Ejercicio del catálogo" : "Ejercicio libre (sin imagen ni video)"}>
                        <MiniaturaEjercicio media={porClave.get(claveEjercicio(ej.nombre))} nombre={ej.nombre} className="h-10 w-10" iconoSize={18} />
                        <span className="absolute -left-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white ring-2 ring-neutral-950">
                          {i + 1}
                        </span>
                      </div>
                      <input
                        list="ejercicios-catalogo"
                        value={ej.nombre}
                        onChange={(e) => setEj("nombre", e.target.value)}
                        className={cx(claseInput, "min-w-0 flex-1 basis-[calc(100%-3.5rem)] font-medium sm:basis-auto")}
                        placeholder="Nombre del ejercicio"
                      />
                      <div className="ml-auto flex shrink-0">
                        <Boton tamano="sm" variante="fantasma" onClick={() => mover(-1)} disabled={i === 0} aria-label="Subir">
                          <ArrowUp size={14} />
                        </Boton>
                        <Boton tamano="sm" variante="fantasma" onClick={() => mover(1)} disabled={i === dia.ejercicios.length - 1} aria-label="Bajar">
                          <ArrowDown size={14} />
                        </Boton>
                        <Boton
                          tamano="sm"
                          variante="fantasma"
                          aria-label="Eliminar ejercicio"
                          onClick={() => actualizarDia(dia.diaSemana, (x) => ({ ...x, ejercicios: x.ejercicios.filter((_, j) => j !== i) }))}
                        >
                          <Trash2 size={14} />
                        </Boton>
                      </div>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <Campo etiqueta="Series">
                        <input inputMode="numeric" value={ej.series} onChange={(e) => setEj("series", e.target.value.replace(/\D/g, ""))} className={claseInput} />
                      </Campo>
                      <Campo etiqueta="Repeticiones">
                        <input value={ej.repeticiones} onChange={(e) => setEj("repeticiones", e.target.value)} className={claseInput} placeholder="10 o 12-10-8" />
                      </Campo>
                      <Campo etiqueta="Peso">
                        <input value={ej.peso} onChange={(e) => setEj("peso", e.target.value)} className={claseInput} placeholder="Ej: 20 kg" />
                      </Campo>
                      <Campo etiqueta="Descanso">
                        <input value={ej.descanso} onChange={(e) => setEj("descanso", e.target.value)} className={claseInput} placeholder="60s" />
                      </Campo>
                    </div>
                    <input value={ej.notas} onChange={(e) => setEj("notas", e.target.value)} className={cx(claseInput, "mt-3")} placeholder="Notas o técnica (opcional)" />
                  </div>
                );
              })}
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <Boton variante="secundario" onClick={() => setEligiendo(true)}>
                <LibraryBig size={16} /> Elegir del catálogo
              </Boton>
              <Boton
                variante="secundario"
                onClick={() => actualizarDia(dia.diaSemana, (x) => ({ ...x, ejercicios: [...x.ejercicios, ejercicioVacio()] }))}
              >
                <Plus size={16} /> Agregar ejercicio libre
              </Boton>
            </div>
            <SelectorCatalogo
              abierto={eligiendo}
              onCerrar={() => setEligiendo(false)}
              catalogo={catalogo}
              onElegir={(nombreEj) =>
                actualizarDia(dia.diaSemana, (x) => {
                  // Si el último ejercicio está vacío, lo completamos en vez de agregar otro
                  const ultimo = x.ejercicios[x.ejercicios.length - 1];
                  const base = ultimo && !ultimo.nombre.trim() ? x.ejercicios.slice(0, -1) : x.ejercicios;
                  return { ...x, ejercicios: [...base, { ...ejercicioVacio(), nombre: nombreEj }] };
                })
              }
            />
            {diasLibres.length > 0 && (
              <p className="mt-3 flex items-center gap-1 text-xs text-neutral-500">
                <Copy size={12} /> Usá “Copiar a...” para repetir este día en otro.
              </p>
            )}
          </Card>
        )}

        {!propia && !plantilla && data.cliente && <AsignarOtros excluir={data.cliente.id} elegidos={tambienA} onCambio={setTambienA} />}

        <MensajeError>{errorForm}</MensajeError>
        {aviso && <p className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">{aviso}</p>}
        <div className="flex justify-end">
          <Boton onClick={guardar} cargando={guardando} disabled={!dias.length} className="w-full py-3 sm:w-auto sm:py-2.5">
            <Check size={16} /> {guardado ? "Guardada" : tambienA.length ? `Guardar y asignar a ${tambienA.length + 1}` : "Guardar rutina"}
          </Boton>
        </div>
      </div>
      {asignando && data.rutina && (
        <AsignarPlantilla plantilla={{ id: data.rutina.id, nombre: data.rutina.nombre }} onCerrar={() => setAsignando(false)} />
      )}
      {eligiendoPlantilla && <ElegirPlantilla onCerrar={() => setEligiendoPlantilla(false)} onElegir={usarPlantilla} />}
    </>
  );
}

/** Grilla con buscador y filtro por grupo muscular para sumar ejercicios del catálogo. */
function SelectorCatalogo({
  abierto,
  onCerrar,
  catalogo,
  onElegir,
}: {
  abierto: boolean;
  onCerrar: () => void;
  catalogo: EjercicioCatalogo[];
  onElegir: (nombre: string) => void;
}) {
  const [busqueda, setBusqueda] = useState("");
  const [grupo, setGrupo] = useState<string | null>(null);
  const [agregados, setAgregados] = useState<string[]>([]);

  const q = claveEjercicio(busqueda);
  const visibles = catalogo.filter((e) => (!grupo || e.grupo === grupo) && (!q || claveEjercicio(e.nombre).includes(q)));
  const gruposConEjercicios = Object.entries(GRUPOS).filter(([g]) => catalogo.some((e) => e.grupo === g));

  const cerrar = () => {
    setAgregados([]);
    onCerrar();
  };

  return (
    <Modal abierto={abierto} onCerrar={cerrar} titulo="Catálogo de ejercicios" descripcion="Tocá los ejercicios que quieras sumar a este día." ancho="max-w-3xl">
      <div className="relative">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
        <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className={cx(claseInput, "pl-9")} placeholder="Buscar ejercicio..." autoFocus />
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <button
          onClick={() => setGrupo(null)}
          className={cx("rounded-full px-3 py-1 text-xs font-medium ring-1 transition", !grupo ? "bg-red-600 text-white ring-red-600" : "text-neutral-300 ring-white/10 hover:bg-white/5")}
        >
          Todos
        </button>
        {gruposConEjercicios.map(([g, label]) => {
          const Icono = iconoGrupo(g);
          return (
            <button
              key={g}
              onClick={() => setGrupo(g)}
              className={cx(
                "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium ring-1 transition",
                grupo === g ? "bg-red-600 text-white ring-red-600" : "text-neutral-300 ring-white/10 hover:bg-white/5"
              )}
            >
              <Icono size={12} /> {label}
            </button>
          );
        })}
      </div>

      {visibles.length === 0 ? (
        <p className="py-10 text-center text-sm text-neutral-500">No hay ejercicios con ese nombre. Podés cargarlo como ejercicio libre.</p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {visibles.map((e) => {
            const veces = agregados.filter((n) => n === e.nombre).length;
            return (
              <button
                key={e.id}
                onClick={() => {
                  onElegir(e.nombre);
                  setAgregados((a) => [...a, e.nombre]);
                }}
                className={cx(
                  "flex items-center gap-2.5 rounded-xl border p-2 text-left transition",
                  veces ? "border-red-500/40 bg-red-600/10" : "border-white/5 bg-white/[0.03] hover:bg-white/[0.06]"
                )}
              >
                <MiniaturaEjercicio media={e} nombre={e.nombre} className="h-11 w-11" iconoSize={18} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-white">{e.nombre}</span>
                  <span className="block text-[11px] text-neutral-500">
                    {veces ? `Agregado${veces > 1 ? ` ×${veces}` : ""}` : GRUPOS[e.grupo as keyof typeof GRUPOS] ?? "General"}
                    {e.videoUrl ? " · con video" : ""}
                  </span>
                </span>
                {veces ? <Check size={16} className="shrink-0 text-red-400" /> : <Plus size={16} className="shrink-0 text-neutral-500" />}
              </button>
            );
          })}
        </div>
      )}
      <div className="mt-5 flex justify-end">
        <Boton onClick={cerrar}>
          <Check size={16} /> Listo{agregados.length ? ` (${agregados.length})` : ""}
        </Boton>
      </div>
    </Modal>
  );
}

/** Elegir otros clientes para darles la misma rutina al guardar. */
function AsignarOtros({ excluir, elegidos, onCambio }: { excluir: string; elegidos: string[]; onCambio: (ids: string[]) => void }) {
  const [abierto, setAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const { data } = useApi<{ clientes: { id: string; name: string; dni: string | null; rutina: { nombre: string } | null }[] }>(
    abierto ? "/api/trainer/clientes" : null
  );
  const q = claveEjercicio(busqueda);
  const lista = (data?.clientes ?? []).filter((c) => c.id !== excluir && (!q || claveEjercicio(c.name).includes(q) || (c.dni ?? "").includes(q)));
  const alternar = (id: string) => onCambio(elegidos.includes(id) ? elegidos.filter((x) => x !== id) : [...elegidos, id]);

  return (
    <Card
      titulo="Asignar también a otros clientes"
      accion={
        <Boton tamano="sm" variante="secundario" onClick={() => setAbierto((a) => !a)}>
          <Users size={14} /> {abierto ? "Ocultar" : elegidos.length ? `${elegidos.length} elegidos` : "Elegir clientes"}
        </Boton>
      }
    >
      {!abierto ? (
        <p className="text-sm text-neutral-500">
          {elegidos.length
            ? `Al guardar, esta rutina reemplaza la de ${elegidos.length} ${elegidos.length === 1 ? "cliente más" : "clientes más"}.`
            : "Si querés darle esta misma rutina a otros clientes, elegilos acá y se les asigna al guardar."}
        </p>
      ) : !data ? (
        <Cargando />
      ) : (
        <>
          <div className="mb-3 flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
              <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className={cx(claseInput, "pl-9")} placeholder="Buscar por nombre o DNI" />
            </div>
            {elegidos.length > 0 && (
              <Boton tamano="sm" variante="fantasma" onClick={() => onCambio([])}>
                Quitar todos
              </Boton>
            )}
          </div>
          <div className="grid max-h-72 gap-1.5 overflow-y-auto sm:grid-cols-2">
            {lista.map((c) => {
              const si = elegidos.includes(c.id);
              return (
                <label
                  key={c.id}
                  className={cx(
                    "flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-sm transition",
                    si ? "border-red-500/40 bg-red-600/10" : "border-white/5 hover:bg-white/[0.04]"
                  )}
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
            {lista.length === 0 && <p className="text-sm text-neutral-500">No hay otros clientes con ese nombre.</p>}
          </div>
          <p className="mt-3 text-xs text-neutral-500">La rutina anterior de cada uno queda en su historial.</p>
        </>
      )}
    </Card>
  );
}
