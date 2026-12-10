import Image from "next/image";
import { ChevronDown } from "lucide-react";

const palabras = ["Entrená", "sin", "excusas."];

const Hero: React.FC = () => {
  return (
    <section id="inicio" className="relative flex h-screen min-h-[640px] items-center justify-center overflow-hidden bg-neutral-950">
      {/* Imagen de fondo con zoom lento */}
      <div className="absolute inset-0 animate-kenburns">
        <Image src="/wolfgym-banner1.jpg" alt="Wolf Gym" fill priority sizes="100vw" className="object-cover" />
      </div>
      <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/55 to-neutral-950" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(0,0,0,0.6)_75%)]" />
      <div className="pointer-events-none absolute -bottom-40 left-1/2 h-[520px] w-[520px] animate-brillo rounded-full bg-red-600/25 blur-[120px]" />

      <div className="relative z-10 max-w-4xl px-4 text-center text-white">
        <p className="mb-6 inline-flex animate-aparecer items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.3em] text-red-400 backdrop-blur [animation-delay:150ms]">
          <span className="h-1.5 w-1.5 rounded-full bg-red-500" /> San Salvador de Jujuy
        </p>

        <h1 className="text-6xl font-black tracking-tighter sm:text-7xl md:text-8xl">
          <span className="block overflow-hidden">
            <span className="block animate-subir [animation-delay:250ms]">
              WOLF <span className="bg-gradient-to-r from-red-500 to-orange-400 bg-clip-text text-transparent">GYM</span>
            </span>
          </span>
        </h1>

        <p className="mt-6 flex flex-wrap justify-center gap-x-3 text-2xl font-semibold text-neutral-100 md:text-3xl">
          {palabras.map((p, i) => (
            <span key={p} className="overflow-hidden">
              <span className="block animate-subir" style={{ animationDelay: `${550 + i * 120}ms` }}>
                {p}
              </span>
            </span>
          ))}
        </p>
        <p className="mx-auto mt-4 max-w-xl animate-aparecer text-lg text-neutral-300 [animation-delay:950ms]">
          Superá tus límites con entrenadores que te arman la rutina y te acompañan todos los días.
        </p>

        <div className="mt-10 flex animate-aparecer flex-col items-center justify-center gap-4 [animation-delay:1150ms] sm:flex-row">
          <a
            href="#membresia"
            className="group relative overflow-hidden rounded-full bg-red-600 px-8 py-4 font-bold text-white shadow-xl shadow-red-600/30 transition duration-300 hover:scale-105 hover:bg-red-500 animate-latido"
          >
            <span className="relative z-10">Conocé nuestras membresías</span>
            <span className="absolute inset-y-0 left-0 w-1/3 animate-destello bg-gradient-to-r from-transparent via-white/30 to-transparent" />
          </a>
          <a
            href="#nosotros"
            className="rounded-full border border-white/20 bg-white/5 px-8 py-4 font-semibold text-white backdrop-blur transition duration-300 hover:border-white/40 hover:bg-white/10"
          >
            Conocé el gimnasio
          </a>
        </div>
      </div>

      <a href="#nosotros" aria-label="Bajar" className="absolute bottom-8 left-1/2 z-10 -translate-x-1/2 animate-flotar text-white/60 hover:text-white">
        <ChevronDown size={32} />
      </a>
    </section>
  );
};

export default Hero;
