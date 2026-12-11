"use client";
// Ventana para instalar la app: usa el cartel del navegador si existe, o explica los pasos (iPhone y otros).
import Image from "next/image";
import { useState } from "react";
import { CheckCircle2, MoreVertical, Share, SquarePlus } from "lucide-react";
import { Boton, Modal } from "./panel/ui";
import { pedirInstalacion, plataforma, useInstalacion } from "@/lib/instalacion";

const VENTAJAS = ["Entrás con un toque, sin buscar la web", "Pantalla completa, como cualquier app", "Tu rutina, racha y cuota siempre a mano"];

function Paso({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-red-600/20 text-xs font-bold text-red-400">{n}</span>
      <span className="text-sm leading-6 text-neutral-300">{children}</span>
    </li>
  );
}

export default function ModalInstalar({ abierto, onCerrar }: { abierto: boolean; onCerrar: () => void }) {
  const { puedeInstalar, instalada } = useInstalacion();
  const [manual, setManual] = useState(false);
  const so = typeof window === "undefined" ? "otra" : plataforma();
  const mostrarPasos = !instalada && (manual || !puedeInstalar);

  async function instalar() {
    const r = await pedirInstalacion();
    if (r === "manual") setManual(true);
    else onCerrar();
  }

  return (
    <Modal abierto={abierto} onCerrar={onCerrar} titulo="Instalá la app de Wolf Gym" ancho="max-w-md">
      <div className="mt-4 space-y-5">
        <div className="flex items-center gap-4">
          <Image src="/pwa/icono-192.png" alt="" width={64} height={64} className="rounded-2xl ring-1 ring-white/10" />
          <ul className="space-y-1.5">
            {VENTAJAS.map((v) => (
              <li key={v} className="flex items-start gap-2 text-sm text-neutral-300">
                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-red-500" /> {v}
              </li>
            ))}
          </ul>
        </div>

        {instalada ? (
          <p className="rounded-xl bg-green-500/10 p-3 text-sm text-green-300 ring-1 ring-green-500/20">
            ¡Listo! La app ya está instalada en este dispositivo. Buscá el lobo en tu pantalla de inicio.
          </p>
        ) : mostrarPasos ? (
          <ol className="space-y-3 rounded-xl bg-white/5 p-4 ring-1 ring-white/10">
            {so === "ios" ? (
              <>
                <Paso n={1}>
                  Abrí esta página en <b>Safari</b> y tocá <Share size={15} className="mb-0.5 inline text-sky-400" /> <b>Compartir</b> (abajo).
                </Paso>
                <Paso n={2}>
                  Elegí <SquarePlus size={15} className="mb-0.5 inline" /> <b>Agregar a inicio</b>.
                </Paso>
                <Paso n={3}>
                  Tocá <b>Agregar</b>. Vas a ver el lobo de Wolf Gym entre tus apps.
                </Paso>
              </>
            ) : (
              <>
                <Paso n={1}>
                  Tocá el menú del navegador <MoreVertical size={15} className="mb-0.5 inline" /> (arriba a la derecha).
                </Paso>
                <Paso n={2}>
                  Elegí <b>Instalar app</b> o <b>Agregar a la pantalla principal</b>.
                </Paso>
                <Paso n={3}>Confirmá y listo: el lobo de Wolf Gym queda entre tus apps.</Paso>
              </>
            )}
          </ol>
        ) : null}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Boton variante="fantasma" onClick={onCerrar}>
            {instalada || mostrarPasos ? "Cerrar" : "Ahora no"}
          </Boton>
          {!instalada && !mostrarPasos && <Boton onClick={instalar}>Instalar</Boton>}
        </div>
        {!instalada && (
          <p className="text-center text-xs text-neutral-500">Si querés hacerlo más tarde, está en tu menú: “Instalar la app”.</p>
        )}
      </div>
    </Modal>
  );
}
