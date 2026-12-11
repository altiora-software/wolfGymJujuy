// Se muestra en la app instalada cuando no hay conexión.
import Image from "next/image";

export const metadata = { title: "Sin conexión - Wolf Gym" };

export default function SinConexion() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-5 bg-neutral-950 px-6 text-center">
      <Image src="/pwa/icono-192.png" alt="Wolf Gym" width={88} height={88} className="rounded-2xl" />
      <h1 className="text-2xl font-extrabold">Estás sin conexión</h1>
      <p className="max-w-xs text-sm text-neutral-400">
        Revisá el wifi o los datos del celular y volvé a intentar. Tu rutina y tus logros te esperan.
      </p>
      <a href="/app" className="rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white active:scale-95">
        Reintentar
      </a>
    </main>
  );
}
