"use client";
// Ajustes de la pantalla de ingreso (kiosco de la entrada).

import { useState } from "react";
import Link from "next/link";
import { Check, DoorOpen, ExternalLink, LogOut } from "lucide-react";
import { Boton, Card, Cargando, Campo, MensajeError, PageHeader, claseInput, cx } from "@/app/components/panel/ui";
import { useApi } from "@/app/components/panel/useApi";

type Config = {
  modoIngreso: "ENTRADA" | "ENTRADA_SALIDA";
  mostrarCuota: boolean;
  mostrarRutina: boolean;
  tituloKiosco: string;
  mensajeKiosco: string;
};

const MODOS = [
  {
    valor: "ENTRADA" as const,
    titulo: "Solo entrada",
    texto: "Cada persona marca su DNI al llegar, una vez por día.",
    icono: DoorOpen,
  },
  {
    valor: "ENTRADA_SALIDA" as const,
    titulo: "Entrada y salida",
    texto: "El mismo DNI marca la entrada al llegar y la salida al irse. Así ves cuánto tiempo se quedó cada uno.",
    icono: LogOut,
  },
];

export default function ConfiguracionAdmin() {
  const { data, cargando, error } = useApi<{ configuracion: Config }>("/api/admin/configuracion");
  return (
    <>
      <PageHeader
        titulo="Pantalla de ingreso"
        descripcion="Elegí cómo se marca la asistencia en la entrada y qué ve cada persona."
        acciones={
          <Link
            href="/ingreso"
            target="_blank"
            className="inline-flex items-center gap-2 rounded-xl bg-white/5 px-4 py-2.5 text-sm font-semibold text-neutral-200 ring-1 ring-white/10 hover:bg-white/10"
          >
            <ExternalLink size={16} /> Ver pantalla
          </Link>
        }
      />
      <MensajeError>{error}</MensajeError>
      {cargando && !data ? <Cargando /> : data && <Formulario inicial={data.configuracion} />}
    </>
  );
}

function Interruptor({ activo, onCambiar, titulo, texto }: { activo: boolean; onCambiar: (v: boolean) => void; titulo: string; texto: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      onClick={() => onCambiar(!activo)}
      className="flex w-full items-center justify-between gap-4 rounded-xl border border-white/5 bg-white/[0.02] p-4 text-left transition hover:bg-white/[0.04]"
    >
      <span>
        <span className="block font-medium text-white">{titulo}</span>
        <span className="block text-sm text-neutral-400">{texto}</span>
      </span>
      <span className={cx("relative h-7 w-12 shrink-0 rounded-full transition", activo ? "bg-red-600" : "bg-white/10")}>
        <span className={cx("absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all", activo ? "left-6" : "left-1")} />
      </span>
    </button>
  );
}

function Formulario({ inicial }: { inicial: Config }) {
  const [form, setForm] = useState<Config>(inicial);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guardado, setGuardado] = useState(false);

  const cambiar = <K extends keyof Config>(campo: K, valor: Config[K]) => {
    setForm((f) => ({ ...f, [campo]: valor }));
    setGuardado(false);
  };

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/configuracion", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "No se pudo guardar.");
      setGuardado(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <form onSubmit={guardar} className="grid gap-6 lg:grid-cols-2">
      <Card titulo="Cómo se marca la asistencia">
        <div className="grid gap-3">
          {MODOS.map(({ valor, titulo, texto, icono: Icono }) => {
            const elegido = form.modoIngreso === valor;
            return (
              <button
                key={valor}
                type="button"
                onClick={() => cambiar("modoIngreso", valor)}
                className={cx(
                  "flex items-start gap-4 rounded-xl border p-4 text-left transition",
                  elegido ? "border-red-500/60 bg-red-600/10" : "border-white/5 bg-white/[0.02] hover:bg-white/[0.04]"
                )}
              >
                <span className={cx("rounded-xl p-2.5 ring-1", elegido ? "bg-red-600 text-white ring-red-500" : "bg-white/5 text-neutral-400 ring-white/10")}>
                  <Icono size={20} />
                </span>
                <span className="flex-1">
                  <span className="block font-semibold text-white">{titulo}</span>
                  <span className="block text-sm text-neutral-400">{texto}</span>
                </span>
                {elegido && <Check size={20} className="mt-1 text-red-400" />}
              </button>
            );
          })}
        </div>
      </Card>

      <Card titulo="Qué se muestra al marcar">
        <div className="grid gap-3">
          <Interruptor
            activo={form.mostrarCuota}
            onCambiar={(v) => cambiar("mostrarCuota", v)}
            titulo="Vencimiento de la cuota"
            texto="Le recuerda al cliente cuándo vence y le avisa si le quedan pocos días."
          />
          <Interruptor
            activo={form.mostrarRutina}
            onCambiar={(v) => cambiar("mostrarRutina", v)}
            titulo="Rutina del día"
            texto="Muestra los ejercicios que le tocan hoy, si tiene una rutina armada."
          />
          <p className="text-xs text-neutral-500">Aunque se oculten, a quien tenga la cuota vencida igual no se le deja entrar.</p>
        </div>
      </Card>

      <Card titulo="Textos de la portada" className="lg:col-span-2">
        <div className="grid gap-4 md:grid-cols-2">
          <Campo etiqueta="Título" ayuda="Se ve grande en la pantalla de inicio.">
            <input className={claseInput} value={form.tituloKiosco} maxLength={60} onChange={(e) => cambiar("tituloKiosco", e.target.value)} />
          </Campo>
          <Campo etiqueta="Mensaje" ayuda="Opcional. Una línea debajo del título.">
            <input className={claseInput} value={form.mensajeKiosco} maxLength={160} onChange={(e) => cambiar("mensajeKiosco", e.target.value)} />
          </Campo>
        </div>
      </Card>

      <div className="flex items-center justify-end gap-3 lg:col-span-2">
        {error && <p className="text-sm text-red-400">{error}</p>}
        {guardado && !error && (
          <p className="flex items-center gap-1.5 text-sm text-emerald-400">
            <Check size={16} /> Guardado. La pantalla de ingreso se actualiza sola en unos minutos (o recargala).
          </p>
        )}
        <Boton type="submit" cargando={guardando}>
          Guardar cambios
        </Boton>
      </div>
    </form>
  );
}
