// Muestra los ejercicios de un día de rutina (panel del cliente y pantalla de ingreso).
import { Dumbbell } from "lucide-react";

export type EjercicioVista = {
  nombre: string;
  series: number | null;
  repeticiones: string | null;
  peso: string | null;
  descanso: string | null;
  notas: string | null;
};

export default function VistaRutinaDia({ ejercicios, grande = false }: { ejercicios: EjercicioVista[]; grande?: boolean }) {
  return (
    <ol className="space-y-2">
      {ejercicios.map((e, i) => (
        <li
          key={i}
          className="animate-aparecer flex items-start gap-3 rounded-xl border border-white/5 bg-white/[0.03] p-3"
          style={{ animationDelay: `${120 + i * 70}ms` }}
        >
          <span className={`flex shrink-0 items-center justify-center rounded-lg bg-red-600/15 font-bold text-red-400 ${grande ? "h-9 w-9 text-sm" : "h-7 w-7 text-xs"}`}>
            {i + 1}
          </span>
          <div className="min-w-0 flex-1">
            <p className={`font-semibold text-white ${grande ? "text-lg" : ""}`}>{e.nombre}</p>
            <p className={`text-neutral-400 ${grande ? "text-sm" : "text-xs"}`}>
              {[
                e.series && e.repeticiones ? `${e.series} × ${e.repeticiones}` : e.series ? `${e.series} series` : e.repeticiones,
                e.peso,
                e.descanso && `descanso ${e.descanso}`,
              ]
                .filter(Boolean)
                .join(" · ") || <span className="inline-flex items-center gap-1"><Dumbbell size={12} /> Según indicación</span>}
            </p>
            {e.notas && <p className="mt-1 text-xs italic text-neutral-500">{e.notas}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
