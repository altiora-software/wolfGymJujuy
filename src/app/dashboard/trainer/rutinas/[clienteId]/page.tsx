"use client";
// Editor de rutina semanal para un cliente.

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowDown, ArrowLeft, ArrowUp, Check, Copy, Plus, Trash2 } from "lucide-react";
import { Boton, Campo, Card, Cargando, MensajeError, PageHeader, Vacio, claseInput, cx } from "@/app/components/panel/ui";
import { enviar, useApi } from "@/app/components/panel/useApi";
import { DIAS_SEMANA, ORDEN_SEMANA, formatoFecha } from "@/lib/membresia";

type EjercicioForm = { nombre: string; series: string; repeticiones: string; peso: string; descanso: string; notas: string };
type DiaForm = { diaSemana: number; titulo: string; ejercicios: EjercicioForm[] };

type RutinaApi = {
  id: string;
  nombre: string;
  objetivo: string | null;
  updatedAt: string;
  entrenador: { name: string } | null;
  dias: {
    diaSemana: number;
    titulo: string | null;
    ejercicios: { nombre: string; series: number | null; repeticiones: string | null; peso: string | null; descanso: string | null; notas: string | null }[];
  }[];
};

type Respuesta = { cliente: { id: string; name: string; dni: string | null }; rutina: RutinaApi | null };

const EJERCICIOS_COMUNES = [
  "Press de banca", "Press inclinado con mancuernas", "Aperturas", "Fondos", "Sentadilla", "Prensa", "Peso muerto",
  "Peso muerto rumano", "Estocadas", "Sillón de cuádriceps", "Camilla de isquios", "Hip thrust", "Gemelos de pie",
  "Dominadas", "Jalón al pecho", "Remo con barra", "Remo con mancuerna", "Remo bajo en polea", "Press militar",
  "Elevaciones laterales", "Pájaros", "Curl de bíceps con barra", "Curl martillo", "Tríceps en polea", "Press francés",
  "Plancha", "Abdominales crunch", "Elevación de piernas", "Bicicleta fija", "Cinta", "Remo ergómetro", "Burpees",
];

const ordenar = (ds: DiaForm[]) => [...ds].sort((a, b) => ORDEN_SEMANA.indexOf(a.diaSemana) - ORDEN_SEMANA.indexOf(b.diaSemana));

const ejercicioVacio = (): EjercicioForm => ({ nombre: "", series: "4", repeticiones: "10", peso: "", descanso: "60s", notas: "" });
const diaVacio = (diaSemana: number): DiaForm => ({ diaSemana, titulo: "", ejercicios: [ejercicioVacio()] });

export default function EditorRutina() {
  const { clienteId } = useParams<{ clienteId: string }>();
  const { data, cargando, error, recargar } = useApi<Respuesta>(`/api/trainer/rutinas/${clienteId}`);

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
    const r = data.rutina;
    setNombre(r?.nombre ?? "Rutina de fuerza");
    setObjetivo(r?.objetivo ?? "");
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
    try {
      await enviar(`/api/trainer/rutinas/${clienteId}`, "PUT", {
        nombre,
        objetivo,
        dias: ordenar(dias).map((d) => ({
          diaSemana: d.diaSemana,
          titulo: d.titulo,
          ejercicios: d.ejercicios.filter((e) => e.nombre.trim()),
        })),
      });
      setGuardado(true);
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
  if (error || !data) return <MensajeError>{error ?? "No se encontró el cliente."}</MensajeError>;

  return (
    <>
      <Link href="/dashboard/trainer" className="mb-4 inline-flex items-center gap-1 text-sm text-neutral-400 hover:text-white">
        <ArrowLeft size={16} /> Volver a alumnos
      </Link>
      <PageHeader
        titulo={`Rutina de ${data.cliente.name}`}
        descripcion={
          data.rutina
            ? `Última actualización ${formatoFecha(data.rutina.updatedAt)}${data.rutina.entrenador ? ` por ${data.rutina.entrenador.name}` : ""}. Al guardar, la anterior queda en el historial.`
            : "Todavía no tiene rutina. Elegí los días que entrena y cargá los ejercicios."
        }
        acciones={
          <Boton onClick={guardar} cargando={guardando} disabled={!dias.length}>
            <Check size={16} /> {guardado ? "Guardada" : "Guardar rutina"}
          </Boton>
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

            <datalist id="ejercicios-comunes">
              {EJERCICIOS_COMUNES.map((e) => (
                <option key={e} value={e} />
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
                  <div key={i} className="rounded-xl border border-white/5 bg-neutral-950/50 p-4">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-red-600/15 text-xs font-bold text-red-400">{i + 1}</span>
                      <input
                        list="ejercicios-comunes"
                        value={ej.nombre}
                        onChange={(e) => setEj("nombre", e.target.value)}
                        className={cx(claseInput, "font-medium")}
                        placeholder="Nombre del ejercicio"
                      />
                      <div className="flex shrink-0">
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
            <Boton
              variante="secundario"
              className="mt-4 w-full"
              onClick={() => actualizarDia(dia.diaSemana, (x) => ({ ...x, ejercicios: [...x.ejercicios, ejercicioVacio()] }))}
            >
              <Plus size={16} /> Agregar ejercicio
            </Boton>
            {diasLibres.length > 0 && (
              <p className="mt-3 flex items-center gap-1 text-xs text-neutral-500">
                <Copy size={12} /> Usá “Copiar a...” para repetir este día en otro.
              </p>
            )}
          </Card>
        )}

        <MensajeError>{errorForm}</MensajeError>
        <div className="flex justify-end">
          <Boton onClick={guardar} cargando={guardando} disabled={!dias.length}>
            <Check size={16} /> {guardado ? "Guardada" : "Guardar rutina"}
          </Boton>
        </div>
      </div>
    </>
  );
}
