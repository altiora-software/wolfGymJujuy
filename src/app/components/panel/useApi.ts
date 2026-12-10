"use client";

import { useCallback, useEffect, useState } from "react";

/** Trae JSON de la API y permite recargar. Si la sesión venció, manda al login. */
export function useApi<T>(url: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const recargar = useCallback(async () => {
    if (!url) return;
    setCargando(true);
    setError(null);
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (res.status === 401) {
        window.location.href = "/login";
        return;
      }
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "No se pudieron cargar los datos.");
      setData(json);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCargando(false);
    }
  }, [url]);

  useEffect(() => {
    recargar();
  }, [recargar]);

  return { data, cargando, error, recargar, setData };
}

/** Envía JSON y devuelve la respuesta; tira Error con el mensaje del servidor. */
export async function enviar<T = unknown>(url: string, method: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.message || "Ocurrió un error.");
  return json as T;
}

export async function cerrarSesion(destino = "/login") {
  await fetch("/api/auth/logout", { method: "POST" });
  window.location.href = destino;
}
