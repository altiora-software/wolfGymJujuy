"use client";
// Ofrece instalar la app la primera vez que alguien entra (una sola vez por dispositivo).
// Después queda el botón "Instalar la app" en el menú del perfil.
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { iniciarInstalacion, plataforma, estaInstalada, useInstalacion } from "@/lib/instalacion";
import ModalInstalar from "./ModalInstalar";

const CLAVE_OFRECIDA = "wg_instalar_ofrecida";
// El kiosco de la entrada y la pantalla sin conexión no muestran el aviso
const SIN_AVISO = ["/ingreso", "/offline"];
const ESPERA_MS = 2500;

function yaOfrecida() {
  try {
    return localStorage.getItem(CLAVE_OFRECIDA) === "1";
  } catch {
    return true;
  }
}

function marcarOfrecida() {
  try {
    localStorage.setItem(CLAVE_OFRECIDA, "1");
  } catch {}
}

export default function InstalarApp() {
  const pathname = usePathname();
  const { puedeInstalar } = useInstalacion();
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    iniciarInstalacion();
  }, []);

  useEffect(() => {
    if (abierto || estaInstalada() || yaOfrecida()) return;
    if (!pathname || SIN_AVISO.some((r) => pathname === r || pathname.startsWith(r + "/"))) return;
    // Android/Chrome avisa cuando se puede instalar; en iPhone hay que explicarlo a mano
    if (!puedeInstalar && plataforma() !== "ios") return;
    const t = setTimeout(() => {
      marcarOfrecida();
      setAbierto(true);
    }, ESPERA_MS);
    return () => clearTimeout(t);
  }, [pathname, puedeInstalar, abierto]);

  return <ModalInstalar abierto={abierto} onCerrar={() => setAbierto(false)} />;
}
