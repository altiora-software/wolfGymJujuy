"use client";
// Avisa a /api/analitica cada vez que se abre una pantalla (para medir el uso de la app).
// No usa cookies de terceros ni servicios externos: todo queda en la base del gimnasio.
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const CLAVE_VISITANTE = "wg_visitante";
// La pantalla del kiosco se mide desde el servidor (cada DNI marcado), no por vistas
const SIN_MEDIR = ["/ingreso"];

function idVisitante() {
  try {
    let id = localStorage.getItem(CLAVE_VISITANTE);
    if (!id) {
      id = crypto.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
      localStorage.setItem(CLAVE_VISITANTE, id);
    }
    return id;
  } catch {
    return undefined;
  }
}

export default function Analitica() {
  const pathname = usePathname();
  const ultima = useRef<{ ruta: string; hora: number } | null>(null);

  useEffect(() => {
    if (!pathname || SIN_MEDIR.some((r) => pathname === r || pathname.startsWith(r + "/"))) return;
    // Evita contar dos veces la misma pantalla si se recarga enseguida (o por el modo estricto de React)
    const ahora = Date.now();
    if (ultima.current && ultima.current.ruta === pathname && ahora - ultima.current.hora < 5000) return;
    ultima.current = { ruta: pathname, hora: ahora };

    const instalada =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const cuerpo = JSON.stringify({ ruta: pathname, visitante: idVisitante(), instalada });
    try {
      if (!navigator.sendBeacon?.("/api/analitica", cuerpo)) {
        fetch("/api/analitica", { method: "POST", body: cuerpo, keepalive: true }).catch(() => {});
      }
    } catch {
      // la analítica nunca debe romper la app
    }
  }, [pathname]);

  return null;
}
