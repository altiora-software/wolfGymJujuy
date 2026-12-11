"use client";
// Muestra los ejercicios de un día de rutina (panel del cliente y pantalla de ingreso),
// con la imagen o ícono de cada uno y, al tocarlo, la técnica en video.
import { useState } from "react";
import { Check, ChevronDown, Dumbbell, PlayCircle } from "lucide-react";
import { claveEjercicio } from "@/lib/ejercicios";
import { ImagenEjercicio, MiniaturaEjercicio, VideoEjercicio, type MediaEjercicio } from "./MediaEjercicio";
import { cx } from "./ui";

export type EjercicioVista = {
  nombre: string;
  series: number | null;
  repeticiones: string | null;
  peso: string | null;
  descanso: string | null;
  notas: string | null;
  media?: MediaEjercicio | null;
};

export type RegistroHoy = { hecho: boolean; peso: number | null; reps: number | null };

/** Para marcar los ejercicios de hoy como hechos y anotar el peso (panel del cliente). */
export type ProgresoDia = {
  registros: Record<string, RegistroHoy>;
  /** Último peso usado en cada ejercicio (por nombre normalizado), para mostrarlo como referencia */
  ultimoPeso: Record<string, number>;
  onCambio: (nombre: string, registro: RegistroHoy) => void;
};

export default function VistaRutinaDia({
  ejercicios,
  grande = false,
  interactivo = true,
  progreso,
}: {
  ejercicios: EjercicioVista[];
  grande?: boolean;
  /** false en la pantalla de ingreso: muestra imágenes pero no abre videos */
  interactivo?: boolean;
  progreso?: ProgresoDia;
}) {
  const [abierto, setAbierto] = useState<number | null>(null);

  return (
    <ol className="space-y-2">
      {ejercicios.map((e, i) => {
        const expandido = interactivo && abierto === i;
        const clave = claveEjercicio(e.nombre);
        const registro = progreso?.registros[clave];
        const hecho = Boolean(registro?.hecho);
        const detalle =
          [
            e.series && e.repeticiones ? `${e.series} × ${e.repeticiones}` : e.series ? `${e.series} series` : e.repeticiones,
            e.peso,
            e.descanso && `descanso ${e.descanso}`,
          ]
            .filter(Boolean)
            .join(" · ") || null;

        const cabecera = (
          <>
            <div className="relative shrink-0">
              <MiniaturaEjercicio
                media={e.media}
                nombre={e.nombre}
                className={grande ? "h-16 w-16" : "h-12 w-12"}
                iconoSize={grande ? 26 : 20}
              />
              <span
                className={cx(
                  "absolute -left-1.5 -top-1.5 flex items-center justify-center rounded-full bg-red-600 font-bold text-white ring-2 ring-neutral-950",
                  grande ? "h-6 w-6 text-xs" : "h-5 w-5 text-[10px]"
                )}
              >
                {i + 1}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className={cx("font-semibold", hecho ? "text-emerald-300" : "text-white", grande && "text-lg")}>{e.nombre}</p>
              <p className={`text-neutral-400 ${grande ? "text-sm" : "text-xs"}`}>
                {detalle ?? (
                  <span className="inline-flex items-center gap-1">
                    <Dumbbell size={12} /> Según indicación
                  </span>
                )}
              </p>
              {e.notas && <p className="mt-1 text-xs italic text-neutral-500">{e.notas}</p>}
              {registro && (registro.peso != null || registro.reps != null) && (
                <p className="mt-1 text-xs font-medium text-emerald-400">
                  Hoy: {[registro.peso != null && `${registro.peso} kg`, registro.reps != null && `${registro.reps} reps`].filter(Boolean).join(" · ")}
                </p>
              )}
            </div>
            {interactivo && (
              <span className="flex shrink-0 items-center gap-1 self-center text-xs text-neutral-500">
                <PlayCircle size={16} className={e.media?.videoUrl ? "text-red-400" : ""} />
                <ChevronDown size={14} className={cx("transition", expandido && "rotate-180")} />
              </span>
            )}
          </>
        );

        return (
          <li
            key={i}
            className={cx(
              "animate-aparecer overflow-hidden rounded-xl border transition-colors",
              hecho ? "border-emerald-500/30 bg-emerald-500/[0.06]" : "border-white/5 bg-white/[0.03]"
            )}
            style={{ animationDelay: `${120 + i * 70}ms` }}
          >
            <div className="flex items-stretch">
              {progreso && (
                <button
                  type="button"
                  onClick={() => progreso.onCambio(e.nombre, { hecho: !hecho, peso: registro?.peso ?? null, reps: registro?.reps ?? null })}
                  aria-pressed={hecho}
                  title={hecho ? "Desmarcar" : "Marcar como hecho"}
                  className="flex shrink-0 items-center pl-3"
                >
                  <span
                    className={cx(
                      "flex h-7 w-7 items-center justify-center rounded-full ring-2 transition",
                      hecho ? "bg-emerald-500 text-neutral-950 ring-emerald-500" : "text-transparent ring-white/20 hover:ring-emerald-400/60"
                    )}
                  >
                    <Check size={16} strokeWidth={3} />
                  </span>
                </button>
              )}
              {interactivo ? (
                <button
                  type="button"
                  onClick={() => setAbierto(expandido ? null : i)}
                  aria-expanded={expandido}
                  className="flex min-w-0 flex-1 items-start gap-3 p-3 text-left transition hover:bg-white/[0.03]"
                >
                  {cabecera}
                </button>
              ) : (
                <div className="flex flex-1 items-start gap-3 p-3">{cabecera}</div>
              )}
            </div>

            {expandido && (
              <div className="space-y-3 border-t border-white/5 p-3">
                {progreso && (
                  <RegistrarPeso
                    key={`${registro?.peso}-${registro?.reps}`}
                    registro={registro}
                    sugerido={progreso.ultimoPeso[clave]}
                    onGuardar={(peso, reps) => progreso.onCambio(e.nombre, { hecho: true, peso, reps })}
                  />
                )}
                {e.media?.imagen && (
                  <ImagenEjercicio
                    imagen={e.media.imagen}
                    imagenFin={e.media.imagenFin}
                    nombre={e.nombre}
                    ajuste="object-contain"
                    className="aspect-[3/2] max-h-80 w-full rounded-xl bg-black/40"
                  />
                )}
                {e.media?.descripcion && <p className="text-sm text-neutral-300">{e.media.descripcion}</p>}
                <VideoEjercicio url={e.media?.videoUrl} nombre={e.nombre} />
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Anotar con cuánto peso y cuántas repeticiones se hizo el ejercicio hoy. */
function RegistrarPeso({
  registro,
  sugerido,
  onGuardar,
}: {
  registro?: RegistroHoy;
  sugerido?: number;
  onGuardar: (peso: number | null, reps: number | null) => void;
}) {
  const [peso, setPeso] = useState(registro?.peso?.toString() ?? "");
  const [reps, setReps] = useState(registro?.reps?.toString() ?? "");
  const aNumero = (v: string) => (v.trim() === "" ? null : Number(v.replace(",", ".")));
  const cambio = peso !== (registro?.peso?.toString() ?? "") || reps !== (registro?.reps?.toString() ?? "");

  return (
    <form
      onSubmit={(ev) => {
        ev.preventDefault();
        onGuardar(aNumero(peso), aNumero(reps));
      }}
      className="rounded-xl bg-black/30 p-3"
    >
      <p className="mb-2 text-xs font-medium text-neutral-300">
        Anotá lo que hiciste hoy{sugerido != null ? ` · la última vez usaste ${sugerido} kg` : ""}
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <label className="w-24">
          <span className="mb-1 block text-[11px] text-neutral-500">Peso (kg)</span>
          <input
            inputMode="decimal"
            value={peso}
            onChange={(ev) => setPeso(ev.target.value.replace(/[^\d.,]/g, ""))}
            placeholder={sugerido != null ? String(sugerido) : "0"}
            className="w-full rounded-lg border border-white/10 bg-neutral-950 px-2.5 py-2 text-sm text-white outline-none focus:border-red-500/60"
          />
        </label>
        <label className="w-20">
          <span className="mb-1 block text-[11px] text-neutral-500">Reps</span>
          <input
            inputMode="numeric"
            value={reps}
            onChange={(ev) => setReps(ev.target.value.replace(/\D/g, ""))}
            className="w-full rounded-lg border border-white/10 bg-neutral-950 px-2.5 py-2 text-sm text-white outline-none focus:border-red-500/60"
          />
        </label>
        <button
          type="submit"
          disabled={!cambio && Boolean(registro?.hecho)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-40"
        >
          <Check size={14} /> {registro?.hecho && !cambio ? "Guardado" : "Guardar y marcar hecho"}
        </button>
      </div>
    </form>
  );
}
