"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

class SesionVencida extends Error {}

async function traer<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  if (res.status === 401) throw new SesionVencida();
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || "No se pudieron cargar los datos.");
  return json as T;
}

/** Trae JSON de la API y permite recargar. Si la sesión venció, manda al login. */
export function useApi<T>(url: string | null) {
  const router = useRouter();
  const [data, setData] = useState<T | null>(null);
  const [cargando, setCargando] = useState(Boolean(url));
  const [error, setError] = useState<string | null>(null);

  const manejarError = useCallback(
    (e: unknown) => {
      if (e instanceof SesionVencida) router.push("/login");
      else setError((e as Error).message);
    },
    [router]
  );

  // Carga inicial y cada vez que cambia la URL
  useEffect(() => {
    if (!url) return;
    let vigente = true;
    traer<T>(url)
      .then((json) => {
        if (!vigente) return;
        setData(json);
        setError(null);
      })
      .catch((e) => vigente && manejarError(e))
      .finally(() => vigente && setCargando(false));
    return () => {
      vigente = false;
    };
  }, [url, manejarError]);

  const recargar = useCallback(async () => {
    if (!url) return;
    setCargando(true);
    try {
      setData(await traer<T>(url));
      setError(null);
    } catch (e) {
      manejarError(e);
    } finally {
      setCargando(false);
    }
  }, [url, manejarError]);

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

/** Cierra la sesión y recarga la app completa en el destino (limpia todo el estado). */
export async function cerrarSesion(destino = "/login") {
  await fetch("/api/auth/logout", { method: "POST" });
  window.location.assign(new URL(destino, window.location.origin).toString());
}
