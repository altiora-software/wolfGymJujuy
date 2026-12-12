"use client";
// Estado de "instalar la app" compartido entre el aviso de la primera visita y el botón del perfil.
import { useSyncExternalStore } from "react";

type EventoInstalar = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export type Plataforma = "ios" | "android" | "otra";

type Estado = { evento: EventoInstalar | null; instalada: boolean };

let estado: Estado = { evento: null, instalada: false };
const oyentes = new Set<() => void>();
let iniciado = false;

function cambiar(nuevo: Partial<Estado>) {
  estado = { ...estado, ...nuevo };
  oyentes.forEach((o) => o());
}

export function estaInstalada() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function plataforma(): Plataforma {
  if (typeof navigator === "undefined") return "otra";
  const ua = navigator.userAgent;
  // iPadOS se presenta como Mac, pero con pantalla táctil
  if (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
  if (/android/i.test(ua)) return "android";
  return "otra";
}

/** Registra el service worker y escucha el aviso de instalación del navegador. Se llama una vez. */
export function iniciarInstalacion() {
  if (iniciado || typeof window === "undefined") return;
  iniciado = true;
  cambiar({ instalada: estaInstalada() });

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // lo mostramos nosotros, con el estilo de Wolf Gym
    cambiar({ evento: e as EventoInstalar });
  });
  window.addEventListener("appinstalled", () => cambiar({ evento: null, instalada: true }));

  if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }
}

/** Abre el cartel nativo de instalación. Devuelve false si el navegador no lo ofrece (hay que explicar a mano). */
export async function pedirInstalacion(): Promise<"aceptada" | "rechazada" | "manual"> {
  const ev = estado.evento;
  if (!ev) return "manual";
  await ev.prompt();
  const { outcome } = await ev.userChoice;
  cambiar({ evento: null, instalada: outcome === "accepted" || estado.instalada });
  return outcome === "accepted" ? "aceptada" : "rechazada";
}

const SERVIDOR: Estado = { evento: null, instalada: false };

export function useInstalacion() {
  const s = useSyncExternalStore(
    (o) => {
      oyentes.add(o);
      return () => oyentes.delete(o);
    },
    () => estado,
    () => SERVIDOR
  );
  return { puedeInstalar: Boolean(s.evento), instalada: s.instalada };
}
