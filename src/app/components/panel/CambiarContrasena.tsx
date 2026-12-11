"use client";
// Modal para cambiar una contraseña: la propia (pide la actual) o la de otra persona (solo admin).

import { useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Boton, Campo, claseInput, MensajeError, Modal } from "./ui";
import { enviar } from "./useApi";

type Props =
  | { modo: "propia"; onCerrar: () => void; onGuardado?: () => void }
  | {
      modo: "admin";
      persona: { id: string; name: string; email: string | null; role: "USER" | "TRAINER" | "ADMIN" };
      onCerrar: () => void;
      onGuardado?: () => void;
    };

export default function CambiarContrasena(props: Props) {
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [repetir, setRepetir] = useState("");
  const [ver, setVer] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [listo, setListo] = useState(false);
  // En modo propio, preguntamos si ya hay contraseña para saber si pedir la actual
  const [info, setInfo] = useState<{ tienePassword: boolean; email: string | null } | null>(null);

  useEffect(() => {
    if (props.modo !== "propia") return;
    fetch("/api/user/password", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => setInfo({ tienePassword: Boolean(j.tienePassword), email: j.email ?? null }))
      .catch(() => setInfo({ tienePassword: true, email: null }));
  }, [props.modo]);

  const pideActual = props.modo === "propia" && info?.tienePassword !== false;
  const email = props.modo === "propia" ? info?.email : props.persona.email;
  const role = props.modo === "admin" ? props.persona.role : null;

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (nueva.length < 6) return setError("La contraseña debe tener al menos 6 caracteres.");
    if (nueva !== repetir) return setError("Las contraseñas no coinciden.");
    setGuardando(true);
    try {
      if (props.modo === "propia") {
        await enviar("/api/user/password", "POST", { actual: actual || undefined, nueva });
      } else {
        await enviar(`/api/admin/usuarios/${props.persona.id}`, "PATCH", { password: nueva });
      }
      setListo(true);
      props.onGuardado?.();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  const titulo = props.modo === "propia" ? "Cambiar mi contraseña" : `Contraseña de ${props.persona.name}`;
  const tipo = ver ? "text" : "password";

  // Clientes y entrenadores entran con DNI; la contraseña solo sirve para entrar con email en /login
  const aviso =
    role && role !== "ADMIN"
      ? email
        ? `Con esta contraseña también va a poder entrar con su email (${email}). Con el DNI sigue entrando igual.`
        : "No tiene email cargado: para que pueda entrar con contraseña, agregale un email desde Editar. Con el DNI sigue entrando igual."
      : undefined;

  return (
    <Modal abierto onCerrar={props.onCerrar} titulo={titulo} descripcion={aviso}>
      {listo ? (
        <div className="space-y-4">
          <p className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
            Listo, la contraseña se cambió.{props.modo === "admin" ? " Pasásela a la persona por un medio seguro." : ""}
          </p>
          <div className="flex justify-end">
            <Boton onClick={props.onCerrar}>Cerrar</Boton>
          </div>
        </div>
      ) : (
        <form onSubmit={guardar} className="space-y-4">
          {pideActual && (
            <Campo etiqueta="Contraseña actual">
              <input type={tipo} required autoComplete="current-password" value={actual} onChange={(e) => setActual(e.target.value)} className={claseInput} />
            </Campo>
          )}
          <Campo etiqueta="Nueva contraseña" ayuda="Mínimo 6 caracteres.">
            <input type={tipo} required minLength={6} autoComplete="new-password" value={nueva} onChange={(e) => setNueva(e.target.value)} className={claseInput} />
          </Campo>
          <Campo etiqueta="Repetir nueva contraseña">
            <input type={tipo} required minLength={6} autoComplete="new-password" value={repetir} onChange={(e) => setRepetir(e.target.value)} className={claseInput} />
          </Campo>
          <button type="button" onClick={() => setVer((v) => !v)} className="flex items-center gap-2 text-xs text-neutral-400 hover:text-white">
            {ver ? <EyeOff size={14} /> : <Eye size={14} />} {ver ? "Ocultar" : "Mostrar"} contraseñas
          </button>
          <MensajeError>{error}</MensajeError>
          <div className="flex justify-end gap-2 pt-2">
            <Boton type="button" variante="secundario" onClick={props.onCerrar}>
              Cancelar
            </Boton>
            <Boton type="submit" cargando={guardando || (props.modo === "propia" && !info)}>
              Cambiar contraseña
            </Boton>
          </div>
        </form>
      )}
    </Modal>
  );
}
