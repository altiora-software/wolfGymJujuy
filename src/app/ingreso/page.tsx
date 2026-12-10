"use client";
// Pantalla de ingreso con DNI (pensada para una tablet o pantalla táctil en la entrada).

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { CalendarClock, Check, Delete, Dumbbell, Loader2, Moon, ShieldAlert } from "lucide-react";
import VistaRutinaDia, { type EjercicioVista } from "@/app/components/panel/VistaRutinaDia";
import { DIAS_SEMANA, ZONA_HORARIA, formatoFecha, textoVencimiento, type EstadoCuota } from "@/lib/membresia";

type Resultado = {
  success: true;
  user: { name: string; role: "TRAINER" | "USER" };
  yaIngresoHoy: boolean;
  cuota: { estado: EstadoCuota; vence: string | null; diasRestantes: number | null } | null;
  rutina: {
    rutina: { nombre: string };
    dia: number;
    delDia: { titulo: string | null; ejercicios: EjercicioVista[] } | null;
  } | null;
  redirect: string;
};

type Estado = { tipo: "teclado" } | { tipo: "cargando" } | { tipo: "ok"; datos: Resultado } | { tipo: "error"; mensaje: string };

const SEGUNDOS_OK = 25;
const SEGUNDOS_ERROR = 6;

export default function IngresoDni() {
  const [dni, setDni] = useState("");
  const [estado, setEstado] = useState<Estado>({ tipo: "teclado" });
  const [restante, setRestante] = useState(0);
  const [hora, setHora] = useState<Date | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    // El reloj arranca en el cliente (en el servidor no hay "hora actual" que mostrar)
    const tick = () => setHora(new Date());
    const inicio = setTimeout(tick, 0);
    const t = setInterval(tick, 1000 * 15);
    return () => {
      clearTimeout(inicio);
      clearInterval(t);
    };
  }, []);

  const reiniciar = useCallback(async (cerrar = true) => {
    if (timer.current) clearInterval(timer.current);
    setDni("");
    setEstado({ tipo: "teclado" });
    // La pantalla es compartida: cerramos la sesión de la persona anterior
    if (cerrar) await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
  }, []);

  const cuentaRegresiva = useCallback(
    (segundos: number) => {
      if (timer.current) clearInterval(timer.current);
      setRestante(segundos);
      timer.current = setInterval(() => {
        setRestante((s) => {
          if (s <= 1) {
            reiniciar();
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    },
    [reiniciar]
  );

  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  const confirmar = useCallback(async () => {
    if (dni.length < 7) {
      setEstado({ tipo: "error", mensaje: "El DNI tiene que tener al menos 7 números." });
      cuentaRegresiva(SEGUNDOS_ERROR);
      return;
    }
    setEstado({ tipo: "cargando" });
    try {
      const res = await fetch("/api/auth/dni", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dni }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "No pudimos validar tu ingreso.");
      setEstado({ tipo: "ok", datos: json });
      cuentaRegresiva(SEGUNDOS_OK);
    } catch (e) {
      setEstado({ tipo: "error", mensaje: (e as Error).message });
      cuentaRegresiva(SEGUNDOS_ERROR);
    }
  }, [dni, cuentaRegresiva]);

  const tecla = useCallback(
    (t: string) => {
      if (estado.tipo !== "teclado") return;
      if (t === "borrar") setDni((d) => d.slice(0, -1));
      else if (t === "ok") confirmar();
      else setDni((d) => (d.length < 9 ? d + t : d));
    },
    [estado.tipo, confirmar]
  );

  // Soporte para teclado físico
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) tecla(e.key);
      else if (e.key === "Backspace") tecla("borrar");
      else if (e.key === "Enter") {
        if (estado.tipo === "teclado") tecla("ok");
        else if (estado.tipo !== "cargando") reiniciar();
      } else if (e.key === "Escape") reiniciar();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tecla, estado.tipo, reiniciar]);

  const dniFormateado = dni.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

  return (
    <main className="relative flex min-h-screen select-none flex-col overflow-hidden bg-neutral-950 text-white">
      {/* Fondo */}
      <div className="pointer-events-none absolute inset-0">
        <Image src="/gimnasio.jpg" alt="" fill priority className="object-cover opacity-15" />
        <div className="absolute inset-0 bg-gradient-to-b from-neutral-950/60 via-neutral-950/90 to-neutral-950" />
        <div className="animate-brillo absolute -top-40 left-1/2 h-[480px] w-[480px] -translate-x-1/2 rounded-full bg-red-600/20 blur-3xl" />
      </div>

      <header className="relative z-10 flex items-center justify-between px-6 py-5 sm:px-10">
        <div className="flex items-center gap-3">
          <Image src="/logosinfondo.png" alt="Wolf Gym" width={48} height={48} className="h-12 w-12 object-contain" />
          <div>
            <p className="whitespace-nowrap text-xl font-extrabold tracking-tight">WOLF GYM</p>
            <p className="text-xs uppercase tracking-[0.3em] text-red-500">Ingreso</p>
          </div>
        </div>
        {hora && (
          <div className="text-right">
            <p className="whitespace-nowrap text-2xl font-bold tabular-nums sm:text-3xl">
              {hora.toLocaleTimeString("es-AR", { timeZone: ZONA_HORARIA, hour: "2-digit", minute: "2-digit" })}
            </p>
            <p className="text-xs text-neutral-400 first-letter:uppercase">
              {hora.toLocaleDateString("es-AR", { timeZone: ZONA_HORARIA, weekday: "long", day: "numeric", month: "long" })}
            </p>
          </div>
        )}
      </header>

      <section className="relative z-10 flex flex-1 items-center justify-center px-4 pb-10">
        {(estado.tipo === "teclado" || estado.tipo === "cargando") && (
          <div className="animate-aparecer w-full max-w-sm">
            <h1 className="text-center text-3xl font-extrabold tracking-tight sm:text-4xl">Marcá tu DNI</h1>
            <p className="mt-2 text-center text-neutral-400">Sin puntos, y tocá Entrar.</p>

            <div className="mt-8 flex h-20 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-4xl font-bold tracking-widest tabular-nums shadow-inner">
              {dni ? dniFormateado : <span className="text-neutral-600">— — — —</span>}
              {estado.tipo === "teclado" && <span className="animate-cursor ml-1 h-9 w-0.5 bg-red-500" />}
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((n) => (
                <Tecla key={n} onClick={() => tecla(n)}>
                  {n}
                </Tecla>
              ))}
              <Tecla onClick={() => tecla("borrar")} variante="sec" aria-label="Borrar">
                <Delete size={28} />
              </Tecla>
              <Tecla onClick={() => tecla("0")}>0</Tecla>
              <Tecla onClick={() => tecla("ok")} variante="ok" disabled={dni.length < 7 || estado.tipo === "cargando"} aria-label="Entrar">
                {estado.tipo === "cargando" ? <Loader2 size={28} className="animate-spin" /> : <span className="text-xl">Entrar</span>}
              </Tecla>
            </div>
          </div>
        )}

        {estado.tipo === "error" && (
          <div className="animate-sacudir w-full max-w-md rounded-3xl border border-red-500/30 bg-red-500/10 p-8 text-center">
            <div className="animate-pop mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-red-600/20 ring-4 ring-red-600/30">
              <ShieldAlert size={40} className="text-red-400" />
            </div>
            <h2 className="mt-6 text-2xl font-bold">No pudimos registrar tu ingreso</h2>
            <p className="mt-3 text-lg text-red-100/80">{estado.mensaje}</p>
            <button onClick={() => reiniciar(false)} className="mt-8 w-full rounded-2xl bg-white/10 py-4 text-lg font-semibold hover:bg-white/15">
              Volver a intentar ({restante})
            </button>
          </div>
        )}

        {estado.tipo === "ok" && <Bienvenida datos={estado.datos} restante={restante} onListo={() => reiniciar()} />}
      </section>
    </main>
  );
}

function Tecla({
  children,
  variante = "num",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variante?: "num" | "sec" | "ok" }) {
  const estilos = {
    num: "bg-white/[0.06] hover:bg-white/10 text-3xl font-semibold ring-1 ring-white/10",
    sec: "bg-white/[0.03] hover:bg-white/10 text-neutral-300 ring-1 ring-white/10",
    ok: "bg-red-600 hover:bg-red-500 font-bold shadow-lg shadow-red-600/30",
  }[variante];
  return (
    <button
      {...props}
      className={`flex h-20 items-center justify-center rounded-2xl transition duration-100 active:scale-95 disabled:opacity-40 ${estilos} ${className}`}
    >
      {children}
    </button>
  );
}

function Bienvenida({ datos, restante, onListo }: { datos: Resultado; restante: number; onListo: () => void }) {
  const nombre = datos.user.name.split(" ")[0];
  const esEntrenador = datos.user.role === "TRAINER";
  const cuota = datos.cuota;
  const avisoCuota = cuota && cuota.estado === "por_vencer";

  return (
    <div className="grid w-full max-w-5xl gap-6 lg:grid-cols-5">
      <div className="animate-aparecer rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center backdrop-blur lg:col-span-2">
        <div className="animate-pop mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-emerald-500/15 ring-4 ring-emerald-500/30">
          <Check size={52} className="text-emerald-400" strokeWidth={3} />
        </div>
        <p className="mt-6 text-sm uppercase tracking-[0.3em] text-emerald-400">{datos.yaIngresoHoy ? "Ya estabas registrado hoy" : "Ingreso registrado"}</p>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight">
          {esEntrenador ? `¡Buen turno, ${nombre}!` : `¡Vamos, ${nombre}!`}
        </h1>

        {cuota && (
          <div
            className={`animate-aparecer mt-6 flex items-center gap-3 rounded-2xl p-4 text-left ${
              avisoCuota ? "bg-amber-500/15 text-amber-100 ring-1 ring-amber-500/30" : "bg-white/[0.04] text-neutral-300"
            }`}
            style={{ animationDelay: "200ms" }}
          >
            <CalendarClock size={28} className={avisoCuota ? "shrink-0 text-amber-400" : "shrink-0 text-neutral-400"} />
            <div>
              <p className="font-semibold">{textoVencimiento(cuota.diasRestantes)}</p>
              <p className="text-sm opacity-80">
                {avisoCuota ? "Acordate de renovarla en recepción." : `Vigente hasta el ${formatoFecha(cuota.vence)}.`}
              </p>
            </div>
          </div>
        )}

        <div className="mt-8 grid gap-3">
          <a href={datos.redirect} className="rounded-2xl bg-red-600 py-4 text-lg font-semibold transition hover:bg-red-500">
            {esEntrenador ? "Ir a mis alumnos" : "Ver mi panel"}
          </a>
          <button onClick={onListo} className="rounded-2xl bg-white/10 py-4 text-lg font-semibold transition hover:bg-white/15">
            Listo ({restante})
          </button>
        </div>
      </div>

      {!esEntrenador && (
        <div className="animate-aparecer rounded-3xl border border-white/10 bg-white/[0.04] p-8 backdrop-blur lg:col-span-3" style={{ animationDelay: "120ms" }}>
          <p className="text-sm uppercase tracking-[0.3em] text-red-500">Tu rutina de hoy</p>
          {!datos.rutina ? (
            <div className="mt-6 flex items-center gap-4 text-neutral-300">
              <Dumbbell size={32} className="text-neutral-500" />
              <p className="text-lg">Todavía no tenés una rutina armada. Pedile a un entrenador que te arme una.</p>
            </div>
          ) : !datos.rutina.delDia ? (
            <div className="mt-6 flex items-center gap-4 text-neutral-300">
              <Moon size={32} className="text-neutral-500" />
              <p className="text-lg">
                Los {DIAS_SEMANA[datos.rutina.dia].toLowerCase()} no tenés nada cargado en “{datos.rutina.rutina.nombre}”. Consultá con tu entrenador qué hacer hoy.
              </p>
            </div>
          ) : (
            <>
              <h2 className="mt-2 text-3xl font-bold">
                {DIAS_SEMANA[datos.rutina.dia]}
                {datos.rutina.delDia.titulo ? ` · ${datos.rutina.delDia.titulo}` : ""}
              </h2>
              <p className="mb-5 text-neutral-400">{datos.rutina.rutina.nombre}</p>
              <div className="max-h-[50vh] overflow-y-auto pr-1">
                <VistaRutinaDia ejercicios={datos.rutina.delDia.ejercicios} grande />
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
