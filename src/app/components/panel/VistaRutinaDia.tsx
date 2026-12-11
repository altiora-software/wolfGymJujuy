"use client";
// Muestra los ejercicios de un día de rutina (panel del cliente y pantalla de ingreso),
// con la imagen o ícono de cada uno y, al tocarlo, la técnica en video.
import { useState } from "react";
import { ChevronDown, Dumbbell, PlayCircle } from "lucide-react";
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

export default function VistaRutinaDia({
  ejercicios,
  grande = false,
  interactivo = true,
}: {
  ejercicios: EjercicioVista[];
  grande?: boolean;
  /** false en la pantalla de ingreso: muestra imágenes pero no abre videos */
  interactivo?: boolean;
}) {
  const [abierto, setAbierto] = useState<number | null>(null);

  return (
    <ol className="space-y-2">
      {ejercicios.map((e, i) => {
        const expandido = interactivo && abierto === i;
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
              <p className={`font-semibold text-white ${grande ? "text-lg" : ""}`}>{e.nombre}</p>
              <p className={`text-neutral-400 ${grande ? "text-sm" : "text-xs"}`}>
                {detalle ?? (
                  <span className="inline-flex items-center gap-1">
                    <Dumbbell size={12} /> Según indicación
                  </span>
                )}
              </p>
              {e.notas && <p className="mt-1 text-xs italic text-neutral-500">{e.notas}</p>}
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
            className="animate-aparecer overflow-hidden rounded-xl border border-white/5 bg-white/[0.03]"
            style={{ animationDelay: `${120 + i * 70}ms` }}
          >
            {interactivo ? (
              <button
                type="button"
                onClick={() => setAbierto(expandido ? null : i)}
                aria-expanded={expandido}
                className="flex w-full items-start gap-3 p-3 text-left transition hover:bg-white/[0.03]"
              >
                {cabecera}
              </button>
            ) : (
              <div className="flex items-start gap-3 p-3">{cabecera}</div>
            )}

            {expandido && (
              <div className="space-y-3 border-t border-white/5 p-3">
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
