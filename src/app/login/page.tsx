// src/app/login/page.tsx
"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Hash, Loader2, ShieldCheck } from "lucide-react";

const inputClase =
  "w-full rounded-xl border border-white/10 bg-neutral-950/60 px-3.5 py-3 text-sm text-white placeholder:text-neutral-500 focus:border-red-500/60 focus:outline-none focus:ring-2 focus:ring-red-500/20";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const [dni, setDni] = useState("");
  const [errorDni, setErrorDni] = useState("");
  const [cargandoDni, setCargandoDni] = useState(false);

  const handleDni = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorDni("");
    setCargandoDni(true);
    try {
      const res = await fetch("/api/auth/dni", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dni }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "No pudimos validar tu DNI");
      // Desde la web se puede pedir ir directo a una sección del panel (ej: ?ir=/dashboard/user/pagar)
      const ir = new URLSearchParams(window.location.search).get("ir");
      window.location.href = ir && data.redirect === "/dashboard/user" && ir.startsWith("/dashboard/user") ? ir : data.redirect;
    } catch (err) {
      setErrorDni((err as Error).message);
      setCargandoDni(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setCargando(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Error al iniciar sesión");
      window.location.href = data.redirect;
    } catch (err) {
      setError((err as Error).message);
      setCargando(false);
    }
  };

  return (
    <section className="relative flex min-h-screen items-center justify-center overflow-hidden bg-neutral-950 px-4 py-12 text-white">
      <div className="pointer-events-none absolute inset-0">
        <Image src="/maquina1.jpg" alt="" fill priority className="object-cover opacity-10" />
        <div className="absolute -top-32 left-1/2 h-[420px] w-[420px] animate-brillo rounded-full bg-red-600/20 blur-3xl" />
      </div>

      <div className="relative w-full max-w-md animate-aparecer">
        <Link href="/" className="mb-8 flex flex-col items-center gap-2">
          <Image src="/logosinfondo.png" alt="Wolf Gym" width={72} height={72} className="h-16 w-16 object-contain" />
          <span className="text-2xl font-black tracking-tight">WOLF GYM</span>
        </Link>

        {/* Clientes y entrenadores: entran a su panel con el DNI */}
        <form onSubmit={handleDni} className="mb-4 rounded-2xl border border-red-500/30 bg-red-600/10 p-6">
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-600 text-white">
              <Hash size={20} />
            </span>
            <div>
              <h1 className="font-semibold">Mi cuenta</h1>
              <p className="text-sm text-neutral-400">Clientes y entrenadores, entrá con tu DNI</p>
            </div>
          </div>
          {errorDni && <p className="mb-3 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-300">{errorDni}</p>}
          <div className="flex gap-2">
            <input
              inputMode="numeric"
              autoComplete="off"
              placeholder="Tu DNI, sin puntos"
              className={inputClase}
              value={dni}
              onChange={(e) => setDni(e.target.value.replace(/\D/g, "").slice(0, 9))}
              required
            />
            <button
              type="submit"
              disabled={cargandoDni || dni.length < 7}
              aria-label="Entrar"
              className="flex shrink-0 items-center justify-center rounded-xl bg-red-600 px-4 font-semibold transition hover:bg-red-500 disabled:opacity-50"
            >
              {cargandoDni ? <Loader2 size={18} className="animate-spin" /> : <ArrowRight size={18} />}
            </button>
          </div>
        </form>

        {/* Administración */}
        <form onSubmit={handleLogin} className="rounded-2xl border border-white/10 bg-neutral-900/80 p-6 backdrop-blur">
          <div className="mb-5 flex items-center gap-2">
            <ShieldCheck size={18} className="text-neutral-400" />
            <h2 className="font-semibold">Acceso administración</h2>
          </div>
          {error && <p className="mb-4 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}

          <input
            type="email"
            placeholder="Email"
            autoComplete="email"
            className="mb-3 w-full rounded-xl border border-white/10 bg-neutral-950/60 px-3.5 py-3 text-sm text-white placeholder:text-neutral-500 focus:border-red-500/60 focus:outline-none focus:ring-2 focus:ring-red-500/20"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Contraseña"
            autoComplete="current-password"
            className="mb-4 w-full rounded-xl border border-white/10 bg-neutral-950/60 px-3.5 py-3 text-sm text-white placeholder:text-neutral-500 focus:border-red-500/60 focus:outline-none focus:ring-2 focus:ring-red-500/20"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button
            type="submit"
            disabled={cargando}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-white py-3 font-semibold text-neutral-900 transition hover:bg-neutral-200 disabled:opacity-60"
          >
            {cargando && <Loader2 size={16} className="animate-spin" />} Ingresar
          </button>

          <div className="mt-4 text-center text-sm">
            <Link href="/forgot-password" className="text-neutral-400 hover:text-white hover:underline">
              ¿Olvidaste tu contraseña?
            </Link>
          </div>
        </form>
      </div>
    </section>
  );
}
