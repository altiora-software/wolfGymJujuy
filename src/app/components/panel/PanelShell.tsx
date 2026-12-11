"use client";
// Estructura común de los paneles: barra lateral con navegación, usuario y salida.

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Download, KeyRound, LogOut, Menu, X, type LucideIcon } from "lucide-react";
import { cx } from "./ui";
import { cerrarSesion, useApi } from "./useApi";
import CambiarContrasena from "./CambiarContrasena";
import ModalInstalar from "../ModalInstalar";
import { useInstalacion } from "@/lib/instalacion";

export type ItemNav = {
  href: string;
  label: string;
  icono: LucideIcon;
  exacto?: boolean;
  /** Nombre corto para la barra inferior del celular */
  corto?: string;
};

type Sesion = { sesion: { name: string; role: "ADMIN" | "TRAINER" | "USER" } };

const NOMBRE_ROL = { ADMIN: "Administrador", TRAINER: "Entrenador", USER: "Cliente" };

export default function PanelShell({
  seccion,
  items,
  extra,
  barraInferior,
  children,
}: {
  seccion: string;
  items: ItemNav[];
  extra?: ReactNode;
  /** En el celular muestra estos accesos fijos abajo, como una app (el menú sigue arriba para el resto) */
  barraInferior?: ItemNav[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [abierto, setAbierto] = useState(false);
  const [cambiandoClave, setCambiandoClave] = useState(false);
  const [instalando, setInstalando] = useState(false);
  const { instalada } = useInstalacion();
  const { data } = useApi<Sesion>("/api/auth/sesion");
  const sesion = data?.sesion;

  const esActivo = ({ href, exacto }: ItemNav) => (exacto ? pathname === href : pathname === href || pathname.startsWith(href + "/"));

  const nav = (
    <nav className="flex flex-col gap-1">
      {items.map((item) => {
        const { href, label, icono: Icono } = item;
        const activo = esActivo(item);
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setAbierto(false)}
            className={cx(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
              activo ? "bg-red-600/15 text-white ring-1 ring-red-500/30" : "text-neutral-400 hover:bg-white/5 hover:text-white"
            )}
          >
            <Icono size={18} className={activo ? "text-red-500" : ""} />
            {label}
          </Link>
        );
      })}
    </nav>
  );

  const pie = (
    <div className="space-y-3 border-t border-white/5 pt-4">
      {extra}
      {sesion && (
        <div className="flex items-center gap-3 px-1">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-red-600/20 text-sm font-bold text-red-400">
            {sesion.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{sesion.name}</p>
            <p className="text-xs text-neutral-500">{NOMBRE_ROL[sesion.role]}</p>
          </div>
        </div>
      )}
      {!instalada && (
        <button
          onClick={() => {
            setAbierto(false);
            setInstalando(true);
          }}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-400 transition hover:bg-red-500/10 hover:text-red-300"
        >
          <Download size={18} /> Instalar la app
        </button>
      )}
      <button
        onClick={() => {
          setAbierto(false);
          setCambiandoClave(true);
        }}
        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-neutral-400 transition hover:bg-white/5 hover:text-white"
      >
        <KeyRound size={18} /> Cambiar contraseña
      </button>
      <button
        onClick={() => cerrarSesion()}
        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-neutral-400 transition hover:bg-red-500/10 hover:text-red-400"
      >
        <LogOut size={18} /> Cerrar sesión
      </button>
    </div>
  );

  const marca = (
    <Link href="/" className="flex items-center gap-3">
      <Image src="/logosinfondo.png" alt="Wolf Gym" width={40} height={40} className="h-10 w-10 object-contain" />
      <div>
        <p className="text-lg font-extrabold leading-none tracking-tight text-white">WOLF GYM</p>
        <p className="mt-1 text-xs uppercase tracking-widest text-red-500">{seccion}</p>
      </div>
    </Link>
  );

  return (
    <div className="min-h-screen bg-neutral-950 text-white">
      {/* Barra lateral de escritorio */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col justify-between border-r border-white/5 bg-neutral-900/60 p-5 backdrop-blur lg:flex">
        <div className="space-y-8">
          {marca}
          {nav}
        </div>
        {pie}
      </aside>

      {/* Barra superior móvil */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/5 bg-neutral-950/90 px-4 py-3 backdrop-blur lg:hidden">
        {marca}
        <button onClick={() => setAbierto(true)} aria-label="Abrir menú" className="rounded-lg p-2 text-neutral-300 hover:bg-white/5">
          <Menu size={22} />
        </button>
      </header>

      {abierto && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setAbierto(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col justify-between bg-neutral-900 p-5">
            <div className="space-y-8">
              <div className="flex items-center justify-between">
                {marca}
                <button onClick={() => setAbierto(false)} aria-label="Cerrar menú" className="rounded-lg p-2 text-neutral-400 hover:bg-white/5">
                  <X size={20} />
                </button>
              </div>
              {nav}
            </div>
            {pie}
          </aside>
        </div>
      )}

      <ModalInstalar abierto={instalando} onCerrar={() => setInstalando(false)} />
      {cambiandoClave && <CambiarContrasena modo="propia" onCerrar={() => setCambiandoClave(false)} />}

      <main className={cx("lg:pl-64", barraInferior && "pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0")}>
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">{children}</div>
      </main>

      {/* Barra inferior móvil (estilo app) */}
      {barraInferior && (
        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-neutral-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg lg:hidden">
          <div className="mx-auto flex max-w-xl">
            {barraInferior.map((item) => {
              const { href, label, corto, icono: Icono } = item;
              const activo = esActivo(item);
              return (
                <Link
                  key={href}
                  href={href}
                  className={cx(
                    "relative flex min-w-0 flex-1 flex-col items-center gap-1 px-1 pb-2 pt-2.5 text-[10px] font-semibold transition active:scale-95",
                    activo ? "text-white" : "text-neutral-500"
                  )}
                >
                  {activo && <span className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-red-500" />}
                  <Icono size={21} className={activo ? "text-red-500" : ""} strokeWidth={activo ? 2.4 : 2} />
                  <span className="w-full truncate text-center">{corto ?? label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
