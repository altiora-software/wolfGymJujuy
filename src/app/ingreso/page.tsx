"use client";
// Pantalla de ingreso del gimnasio (tablet o pantalla táctil en la entrada).
// Muestra una portada; al tocar el botón se abre el teclado numérico en un modal.
// Según la configuración del administrador marca solo la entrada, o entrada y salida.

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { CalendarClock, Check, Delete, DoorOpen, Dumbbell, Flame, Hash, Loader2, LogOut, Moon, ShieldAlert, X } from "lucide-react";
import VistaRutinaDia, { type EjercicioVista } from "@/app/components/panel/VistaRutinaDia";
import { DIAS_SEMANA, ZONA_HORARIA, formatoFecha, formatoHora, textoVencimiento, type EstadoCuota } from "@/lib/membresia";

type Usuario = { name: string; role: "TRAINER" | "USER" };

type Entrada = {
  success: true;
  tipo: "entrada";
  modoIngreso: "ENTRADA" | "ENTRADA_SALIDA";
  user: Usuario;
  yaIngresoHoy: boolean;
  mostrarRutina: boolean;
  cuota: { estado: EstadoCuota; vence: string | null; diasRestantes: number | null } | null;
  rutina: {
    rutina: { nombre: string };
    dia: number;
    delDia: { titulo: string | null; ejercicios: EjercicioVista[] } | null;
  } | null;
  motivacion?: { racha: number; diasEntrenados: number; diasEstaSemana: number; metaSemanal: number; nivel: string; numeroNivel: number } | null;
};

const HITOS = [10, 25, 50, 75, 100, 150, 200, 250, 300, 365, 400, 500];

type Salida = { success: true; tipo: "salida"; user: Usuario; entrada: string; minutos: number };

type Config = { modoIngreso: "ENTRADA" | "ENTRADA_SALIDA"; tituloKiosco: string; mensajeKiosco: string };

type Estado =
  | { tipo: "inicio" }
  | { tipo: "teclado"; cargando: boolean }
  | { tipo: "entrada"; datos: Entrada }
  | { tipo: "salida"; datos: Salida }
  | { tipo: "error"; mensaje: string };

const SEGUNDOS_OK = 25;
const SEGUNDOS_SALIDA = 8;
const SEGUNDOS_ERROR = 6;
const SEGUNDOS_TECLADO = 30; // si nadie toca nada, el modal se cierra solo

const CONFIG_INICIAL: Config = {
  modoIngreso: "ENTRADA",
  tituloKiosco: "Bienvenido a Wolf Gym",
  mensajeKiosco: "Tocá el botón y marcá tu DNI para registrar tu ingreso.",
};

function duracion(minutos: number) {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export default function IngresoDni() {
  const [config, setConfig] = useState<Config>(CONFIG_INICIAL);
  const [dni, setDni] = useState("");
  const [estado, setEstado] = useState<Estado>({ tipo: "inicio" });
  const [restante, setRestante] = useState(0);
  const [hora, setHora] = useState<Date | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const inactividad = useRef<ReturnType<typeof setTimeout> | null>(null);

  const conSalida = config.modoIngreso === "ENTRADA_SALIDA";

  const cargarConfig = useCallback(() => {
    fetch("/api/ingreso")
      .then((r) => (r.ok ? r.json() : null))
      .then((c: Config | null) => c && setConfig(c))
      .catch(() => {});
  }, []);

  useEffect(() => {
    // El reloj arranca en el cliente (en el servidor no hay "hora actual" que mostrar)
    const tick = () => setHora(new Date());
    const inicio = setTimeout(() => {
      tick();
      cargarConfig();
    }, 0);
    const t = setInterval(tick, 1000 * 15);
    // Si el admin cambia la configuración, la pantalla se entera sola
    const c = setInterval(cargarConfig, 1000 * 60 * 5);
    return () => {
      clearTimeout(inicio);
      clearInterval(t);
      clearInterval(c);
    };
  }, [cargarConfig]);

  const limpiarTimers = () => {
    if (timer.current) clearInterval(timer.current);
    if (inactividad.current) clearTimeout(inactividad.current);
  };

  const volverAlInicio = useCallback(() => {
    limpiarTimers();
    setDni("");
    setEstado({ tipo: "inicio" });
  }, []);

  const vigilarInactividad = useCallback(() => {
    if (inactividad.current) clearTimeout(inactividad.current);
    inactividad.current = setTimeout(volverAlInicio, SEGUNDOS_TECLADO * 1000);
  }, [volverAlInicio]);

  const abrirTeclado = useCallback(() => {
    limpiarTimers();
    setDni("");
    setEstado({ tipo: "teclado", cargando: false });
    vigilarInactividad();
  }, [vigilarInactividad]);

  const cuentaRegresiva = useCallback(
    (segundos: number) => {
      limpiarTimers();
      setRestante(segundos);
      timer.current = setInterval(() => {
        setRestante((s) => {
          if (s <= 1) {
            volverAlInicio();
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    },
    [volverAlInicio]
  );

  useEffect(() => () => limpiarTimers(), []);

  const confirmar = useCallback(async () => {
    if (dni.length < 7) return;
    if (inactividad.current) clearTimeout(inactividad.current);
    setEstado({ tipo: "teclado", cargando: true });
    try {
      const res = await fetch("/api/ingreso", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dni }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "No pudimos validar tu ingreso.");
      if (json.tipo === "salida") {
        setEstado({ tipo: "salida", datos: json });
        cuentaRegresiva(SEGUNDOS_SALIDA);
      } else {
        setEstado({ tipo: "entrada", datos: json });
        cuentaRegresiva(SEGUNDOS_OK);
      }
    } catch (e) {
      setEstado({ tipo: "error", mensaje: (e as Error).message });
      cuentaRegresiva(SEGUNDOS_ERROR);
    }
  }, [dni, cuentaRegresiva]);

  const tecla = useCallback(
    (t: string) => {
      if (estado.tipo !== "teclado" || estado.cargando) return;
      vigilarInactividad();
      if (t === "borrar") setDni((d) => d.slice(0, -1));
      else if (t === "ok") confirmar();
      else setDni((d) => (d.length < 9 ? d + t : d));
    },
    [estado, confirmar, vigilarInactividad]
  );

  // Soporte para teclado físico (o lector conectado a la tablet)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (estado.tipo === "inicio") {
        if (/^\d$/.test(e.key)) {
          abrirTeclado();
          setDni(e.key);
        } else if (e.key === "Enter") abrirTeclado();
        return;
      }
      if (/^\d$/.test(e.key)) tecla(e.key);
      else if (e.key === "Backspace") tecla("borrar");
      else if (e.key === "Enter") {
        if (estado.tipo === "teclado") tecla("ok");
        else volverAlInicio();
      } else if (e.key === "Escape") volverAlInicio();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tecla, estado.tipo, abrirTeclado, volverAlInicio]);

  const dniFormateado = dni.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const cargando = estado.tipo === "teclado" && estado.cargando;
  const mostrarPortada = estado.tipo === "inicio" || estado.tipo === "teclado";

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
            <p className="text-xs uppercase tracking-[0.3em] text-red-500">{conSalida ? "Entrada y salida" : "Ingreso"}</p>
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
        {/* Portada */}
        {mostrarPortada && (
          <div className="animate-aparecer flex max-w-2xl flex-col items-center text-center">
            <Image src="/logosinfondo.png" alt="" width={160} height={160} className="h-32 w-32 object-contain drop-shadow-[0_0_35px_rgba(220,38,38,0.35)] sm:h-40 sm:w-40" />
            <h1 className="mt-6 text-4xl font-black tracking-tight sm:text-6xl">{config.tituloKiosco}</h1>
            {config.mensajeKiosco && <p className="mt-4 text-lg text-neutral-300 sm:text-xl">{config.mensajeKiosco}</p>}
            <button
              onClick={abrirTeclado}
              className="group relative mt-10 flex items-center gap-4 rounded-3xl bg-red-600 px-10 py-6 text-2xl font-bold shadow-2xl shadow-red-600/30 transition hover:bg-red-500 active:scale-95 sm:text-3xl"
            >
              <span className="absolute inset-0 -z-10 animate-ping rounded-3xl bg-red-600/30 [animation-duration:2.5s]" />
              <Hash size={32} />
              {conSalida ? "Marcar entrada o salida" : "Marcar ingreso"}
            </button>
            <p className="mt-5 text-sm text-neutral-500">
              {conSalida ? "Usá el mismo botón al llegar y al irte." : "Se marca una vez por día."}
            </p>
          </div>
        )}

        {estado.tipo === "error" && (
          <div className="animate-sacudir w-full max-w-md rounded-3xl border border-red-500/30 bg-red-500/10 p-8 text-center">
            <div className="animate-pop mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-red-600/20 ring-4 ring-red-600/30">
              <ShieldAlert size={40} className="text-red-400" />
            </div>
            <h2 className="mt-6 text-2xl font-bold">No pudimos registrarte</h2>
            <p className="mt-3 text-lg text-red-100/80">{estado.mensaje}</p>
            <button onClick={abrirTeclado} className="mt-8 w-full rounded-2xl bg-white/10 py-4 text-lg font-semibold hover:bg-white/15">
              Volver a intentar ({restante})
            </button>
          </div>
        )}

        {estado.tipo === "salida" && <Despedida datos={estado.datos} restante={restante} onListo={volverAlInicio} />}
        {estado.tipo === "entrada" && <Bienvenida datos={estado.datos} restante={restante} onListo={volverAlInicio} />}
      </section>

      {/* Modal con el teclado numérico */}
      {estado.tipo === "teclado" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md" onClick={volverAlInicio}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Ingresá tu DNI"
            onClick={(e) => e.stopPropagation()}
            className="animate-pop relative w-full max-w-sm rounded-3xl border border-white/10 bg-neutral-900/95 p-6 shadow-2xl"
          >
            <button onClick={volverAlInicio} aria-label="Cerrar" className="absolute right-4 top-4 rounded-xl p-2 text-neutral-400 hover:bg-white/10 hover:text-white">
              <X size={24} />
            </button>
            <h2 className="text-center text-2xl font-extrabold tracking-tight">Marcá tu DNI</h2>
            <p className="mt-1 text-center text-neutral-400">Sin puntos, y tocá {conSalida ? "Marcar" : "Entrar"}.</p>

            <div className="mt-6 flex h-20 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-4xl font-bold tracking-widest tabular-nums shadow-inner">
              {dni ? dniFormateado : <span className="text-neutral-600">— — — —</span>}
              {!cargando && <span className="animate-cursor ml-1 h-9 w-0.5 bg-red-500" />}
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((n) => (
                <Tecla key={n} onClick={() => tecla(n)}>
                  {n}
                </Tecla>
              ))}
              <Tecla onClick={() => tecla("borrar")} variante="sec" aria-label="Borrar">
                <Delete size={28} />
              </Tecla>
              <Tecla onClick={() => tecla("0")}>0</Tecla>
              <Tecla onClick={() => tecla("ok")} variante="ok" disabled={dni.length < 7 || cargando} aria-label={conSalida ? "Marcar" : "Entrar"}>
                {cargando ? <Loader2 size={28} className="animate-spin" /> : <span className="text-xl">{conSalida ? "Marcar" : "Entrar"}</span>}
              </Tecla>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function Despedida({ datos, restante, onListo }: { datos: Salida; restante: number; onListo: () => void }) {
  const nombre = datos.user.name.split(" ")[0];
  return (
    <div className="animate-aparecer w-full max-w-md rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center backdrop-blur">
      <div className="animate-pop mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-sky-500/15 ring-4 ring-sky-500/30">
        <LogOut size={46} className="text-sky-400" strokeWidth={2.5} />
      </div>
      <p className="mt-6 text-sm uppercase tracking-[0.3em] text-sky-400">Salida registrada</p>
      <h1 className="mt-2 text-4xl font-extrabold tracking-tight">¡Hasta la próxima, {nombre}!</h1>
      <div className="mt-6 flex items-center justify-center gap-3 rounded-2xl bg-white/[0.04] p-4 text-neutral-300">
        <DoorOpen size={26} className="shrink-0 text-neutral-400" />
        <p>
          Entraste a las <b className="text-white">{formatoHora(datos.entrada)}</b> y estuviste <b className="text-white">{duracion(datos.minutos)}</b>.
        </p>
      </div>
      <button onClick={onListo} className="mt-8 w-full rounded-2xl bg-red-600 py-4 text-lg font-semibold transition hover:bg-red-500">
        Listo ({restante})
      </button>
    </div>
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

function Bienvenida({ datos, restante, onListo }: { datos: Entrada; restante: number; onListo: () => void }) {
  const nombre = datos.user.name.split(" ")[0];
  const esEntrenador = datos.user.role === "TRAINER";
  const cuota = datos.cuota;
  const avisoCuota = cuota && cuota.estado === "por_vencer";

  return (
    <div className={datos.mostrarRutina ? "grid w-full max-w-5xl gap-6 lg:grid-cols-5" : "w-full max-w-md"}>
      <div className={`animate-aparecer rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center backdrop-blur ${datos.mostrarRutina ? "lg:col-span-2" : ""}`}>
        <div className="animate-pop mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-emerald-500/15 ring-4 ring-emerald-500/30">
          <Check size={52} className="text-emerald-400" strokeWidth={3} />
        </div>
        <p className="mt-6 text-sm uppercase tracking-[0.3em] text-emerald-400">{datos.yaIngresoHoy ? "Ya estabas registrado hoy" : datos.modoIngreso === "ENTRADA_SALIDA" ? "Entrada registrada" : "Ingreso registrado"}</p>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight">
          {esEntrenador ? `¡Buen turno, ${nombre}!` : `¡Vamos, ${nombre}!`}
        </h1>

        {datos.motivacion && <RachaKiosco m={datos.motivacion} />}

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
          <button onClick={onListo} className="rounded-2xl bg-red-600 py-4 text-lg font-semibold transition hover:bg-red-500">
            Listo ({restante})
          </button>
        </div>
      </div>

      {datos.mostrarRutina && (
        <div className="animate-aparecer rounded-3xl border border-white/10 bg-white/[0.04] p-8 backdrop-blur lg:col-span-3" style={{ animationDelay: "120ms" }}>
          <p className="text-sm uppercase tracking-[0.3em] text-red-500">Tu rutina de hoy</p>
          {!datos.rutina ? (
            <div className="mt-6 flex items-center gap-4 text-neutral-300">
              <Dumbbell size={32} className="text-neutral-500" />
              <p className="text-lg">Todavía no tenés una rutina armada. Armala vos desde tu panel o pedísela a un entrenador.</p>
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
                <VistaRutinaDia ejercicios={datos.rutina.delDia.ejercicios} grande interactivo={false} />
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/** Racha, días entrenados y nivel del cliente: un empujoncito al entrar. */
function RachaKiosco({ m }: { m: NonNullable<Entrada["motivacion"]> }) {
  const hito = HITOS.includes(m.diasEntrenados);
  const semanaCompleta = m.diasEstaSemana >= m.metaSemanal;
  return (
    <div className="animate-aparecer mt-6 rounded-2xl bg-gradient-to-br from-orange-500/20 to-red-600/20 p-4 text-left ring-1 ring-orange-500/30" style={{ animationDelay: "120ms" }}>
      <div className="flex items-center gap-4">
        <div className="animate-pop flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-red-600 shadow-lg shadow-red-600/40" style={{ animationDelay: "250ms" }}>
          <Flame size={36} className="animate-flotar text-amber-100" fill="currentColor" strokeWidth={1.5} />
        </div>
        <div className="min-w-0">
          <p className="text-2xl font-black leading-tight">
            {m.racha} {m.racha === 1 ? "semana" : "semanas"} de racha
          </p>
          <p className="text-sm text-orange-100/80">
            Día #{m.diasEntrenados} en Wolf Gym · Nv {m.numeroNivel} {m.nivel}
          </p>
        </div>
      </div>
      <p className="mt-3 text-sm font-semibold text-amber-200">
        {hito
          ? `¡Hoy cumplís ${m.diasEntrenados} días entrenando! 🏆`
          : semanaCompleta
            ? "¡Semana perfecta! Cumpliste tu meta de días. 🎯"
            : `Esta semana: ${m.diasEstaSemana} de ${m.metaSemanal} días. ¡Vamos por más! 💪`}
      </p>
    </div>
  );
}
