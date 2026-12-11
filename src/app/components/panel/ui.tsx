"use client";
// Componentes visuales compartidos por los paneles (admin, entrenador y cliente).

import * as Dialog from "@radix-ui/react-dialog";
import { Loader2, X, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { ETIQUETA_CUOTA, type EstadoCuota } from "@/lib/membresia";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function PageHeader({ titulo, descripcion, acciones }: { titulo: string; descripcion?: string; acciones?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">{titulo}</h1>
        {descripcion && <p className="mt-1 text-sm text-neutral-400">{descripcion}</p>}
      </div>
      {acciones && <div className="flex flex-wrap gap-2">{acciones}</div>}
    </div>
  );
}

export function Card({ children, className, titulo, accion }: { children: ReactNode; className?: string; titulo?: string; accion?: ReactNode }) {
  return (
    <section className={cx("min-w-0 rounded-2xl border border-white/5 bg-neutral-900/80 p-4 shadow-lg shadow-black/20 sm:p-5", className)}>
      {(titulo || accion) && (
        <div className="mb-4 flex items-center justify-between gap-2">
          {titulo && <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-400">{titulo}</h2>}
          {accion}
        </div>
      )}
      {children}
    </section>
  );
}

const TONOS = {
  rojo: "bg-red-500/10 text-red-400 ring-red-500/20",
  verde: "bg-emerald-500/10 text-emerald-400 ring-emerald-500/20",
  amarillo: "bg-amber-500/10 text-amber-400 ring-amber-500/20",
  azul: "bg-sky-500/10 text-sky-400 ring-sky-500/20",
  gris: "bg-white/5 text-neutral-300 ring-white/10",
};
export type Tono = keyof typeof TONOS;

export function StatCard({
  etiqueta,
  valor,
  detalle,
  icono: Icono,
  tono = "gris",
}: {
  etiqueta: string;
  valor: ReactNode;
  detalle?: string;
  icono: LucideIcon;
  tono?: Tono;
}) {
  return (
    <div className="h-full min-w-0 rounded-2xl border border-white/5 bg-neutral-900/80 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 text-xs text-neutral-400 sm:text-sm">{etiqueta}</p>
        <span className={cx("shrink-0 rounded-xl p-1.5 ring-1 sm:p-2", TONOS[tono])}>
          <Icono size={16} className="sm:h-[18px] sm:w-[18px]" />
        </span>
      </div>
      <p className="mt-2 text-2xl font-bold tabular-nums text-white sm:mt-3 sm:text-3xl">{valor}</p>
      {detalle && <p className="mt-1 text-[11px] leading-snug text-neutral-500 sm:text-xs">{detalle}</p>}
    </div>
  );
}

export function Badge({ children, tono = "gris" }: { children: ReactNode; tono?: Tono }) {
  return (
    <span className={cx("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1", TONOS[tono])}>
      {children}
    </span>
  );
}

const TONO_CUOTA: Record<EstadoCuota, Tono> = {
  al_dia: "verde",
  por_vencer: "amarillo",
  vencida: "rojo",
  sin_pagos: "gris",
};

export function BadgeCuota({ estado, diasRestantes }: { estado: EstadoCuota; diasRestantes?: number | null }) {
  let texto = ETIQUETA_CUOTA[estado];
  if (estado === "por_vencer" && diasRestantes != null) texto = diasRestantes === 0 ? "Vence hoy" : `Vence en ${diasRestantes} d`;
  return <Badge tono={TONO_CUOTA[estado]}>{texto}</Badge>;
}

type BotonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: "primario" | "secundario" | "peligro" | "fantasma";
  cargando?: boolean;
  tamano?: "sm" | "md";
};

export function Boton({ variante = "primario", cargando, tamano = "md", className, children, disabled, ...props }: BotonProps) {
  return (
    <button
      {...props}
      disabled={disabled || cargando}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60 disabled:cursor-not-allowed disabled:opacity-50",
        tamano === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-2.5 text-sm",
        variante === "primario" && "bg-red-600 text-white hover:bg-red-500",
        variante === "secundario" && "bg-white/5 text-neutral-200 ring-1 ring-white/10 hover:bg-white/10",
        variante === "peligro" && "bg-red-500/10 text-red-400 ring-1 ring-red-500/20 hover:bg-red-500/20",
        variante === "fantasma" && "text-neutral-400 hover:bg-white/5 hover:text-white",
        className
      )}
    >
      {cargando && <Loader2 size={16} className="animate-spin" />}
      {children}
    </button>
  );
}

export const claseInput =
  "w-full rounded-xl border border-white/10 bg-neutral-950/60 px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-red-500/60 focus:outline-none focus:ring-2 focus:ring-red-500/20";

export function Campo({ etiqueta, ayuda, children }: { etiqueta: string; ayuda?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-neutral-300">{etiqueta}</span>
      {children}
      {ayuda && <span className="mt-1 block text-xs text-neutral-500">{ayuda}</span>}
    </label>
  );
}

export function Modal({
  abierto,
  onCerrar,
  titulo,
  descripcion,
  children,
  ancho = "max-w-lg",
}: {
  abierto: boolean;
  onCerrar: () => void;
  titulo: string;
  descripcion?: string;
  children: ReactNode;
  ancho?: string;
}) {
  return (
    <Dialog.Root open={abierto} onOpenChange={(v) => !v && onCerrar()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" />
        <Dialog.Content
          className={cx(
            // Celular: hoja que sube desde abajo. Tablet y escritorio: ventana centrada.
            "fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[92dvh] w-full animate-aparecer overflow-y-auto rounded-t-3xl border border-white/10 bg-neutral-900 p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-white shadow-2xl",
            "sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:max-h-[90vh] sm:w-[92%] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:animate-none sm:rounded-2xl sm:p-6",
            ancho
          )}
        >
          <span aria-hidden className="mx-auto -mt-1 mb-4 block h-1 w-10 rounded-full bg-white/20 sm:hidden" />
          <Dialog.Title className="pr-8 text-lg font-bold">{titulo}</Dialog.Title>
          {descripcion ? (
            <Dialog.Description className="mt-1 text-sm text-neutral-400">{descripcion}</Dialog.Description>
          ) : (
            <Dialog.Description className="sr-only">{titulo}</Dialog.Description>
          )}
          <div className="mt-5">{children}</div>
          <Dialog.Close asChild>
            <button aria-label="Cerrar" className="absolute right-4 top-4 rounded-lg p-1 text-neutral-400 hover:bg-white/5 hover:text-white">
              <X size={20} />
            </button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function Vacio({ titulo, descripcion, accion }: { titulo: string; descripcion?: string; accion?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-white/10 px-6 py-12 text-center">
      <p className="font-semibold text-neutral-200">{titulo}</p>
      {descripcion && <p className="mx-auto mt-1 max-w-sm text-sm text-neutral-500">{descripcion}</p>}
      {accion && <div className="mt-4">{accion}</div>}
    </div>
  );
}

export function Cargando({ texto = "Cargando..." }: { texto?: string }) {
  return (
    <div className="flex items-center gap-2 py-10 text-sm text-neutral-400">
      <Loader2 size={18} className="animate-spin" /> {texto}
    </div>
  );
}

export function MensajeError({ children }: { children: ReactNode }) {
  if (!children) return null;
  return <p className="rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-300">{children}</p>;
}

/** Tabla responsive con estilo común. */
export function Tabla({ columnas, children }: { columnas: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-white/5 bg-neutral-900/80">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="border-b border-white/5 text-left text-xs uppercase tracking-wider text-neutral-500">
            {columnas.map((c) => (
              <th key={c} className="whitespace-nowrap px-4 py-3 font-medium">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">{children}</tbody>
      </table>
    </div>
  );
}
