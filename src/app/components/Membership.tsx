"use client";
// Planes y precios de la web. Salen de la base: los edita el administrador en "Planes y precios".

import { useEffect, useState } from "react";
import Link from "next/link";
import { FaTimes, FaWhatsapp } from "react-icons/fa";
import { Check, Landmark, Star } from "lucide-react";
import DatosTransferencia, { hayDatosTransferencia, type DatosPagoVista } from "./panel/DatosTransferencia";
import { formatoPesos, textoDuracion } from "@/lib/membresia";

type Plan = { id: string; nombre: string; precio: number; duracion: number; unidad: string; descripcion: string | null; beneficios: string[]; destacado: boolean };

const WHATSAPP_POR_DEFECTO = "5493884296102";

const Membership: React.FC = () => {
  const [planes, setPlanes] = useState<Plan[] | null>(null);
  const [datosPago, setDatosPago] = useState<DatosPagoVista | null>(null);
  const [elegido, setElegido] = useState<Plan | null>(null);

  useEffect(() => {
    fetch("/api/planes")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        setPlanes(d.planes);
        setDatosPago(d.datosPago);
      })
      .catch(() => setPlanes([]));
  }, []);

  const whatsapp = datosPago?.whatsapp || WHATSAPP_POR_DEFECTO;
  const transferencia = hayDatosTransferencia(datosPago);

  return (
    <section id="membresia" className="bg-[#1a1a1a] py-16 text-white">
      <div className="container mx-auto max-w-6xl px-4 md:px-6 lg:px-12">
        <h2 className="mb-4 text-center text-4xl font-extrabold text-red-600">Membresía Wolf Gym</h2>
        <p className="mx-auto mb-12 max-w-xl text-center text-gray-400">Elegí el plan que mejor se adapta a vos. Tocá cualquiera para ver qué incluye y cómo pagarlo.</p>

        {planes === null ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-44 animate-pulse rounded-2xl bg-white/5" />
            ))}
          </div>
        ) : planes.length === 0 ? (
          <p className="text-center text-gray-400">
            Consultanos por los planes y precios vigentes{" "}
            <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className="text-green-400 underline">
              por WhatsApp
            </a>
            .
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {planes.map((p) => (
              <button
                key={p.id}
                onClick={() => setElegido(p)}
                className={`tarjeta-premium relative flex flex-col items-center rounded-2xl p-6 text-center text-white ${p.destacado ? "ring-2 ring-red-600" : ""}`}
              >
                {p.destacado && (
                  <span className="absolute -top-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-red-600 px-3 py-1 text-xs font-bold uppercase tracking-wide">
                    <Star size={12} /> Más elegido
                  </span>
                )}
                <span className="text-lg font-semibold">{p.nombre}</span>
                <span className="mt-3 text-3xl font-extrabold tabular-nums">{formatoPesos(p.precio)}</span>
                <span className="mt-1 text-xs uppercase tracking-wider text-gray-400">{textoDuracion(p)}</span>
                {p.descripcion && <span className="mt-3 text-sm text-gray-400">{p.descripcion}</span>}
                <span className="mt-4 text-sm font-semibold text-red-500">Ver detalle →</span>
              </button>
            ))}
          </div>
        )}

        <div className="mt-10 text-center">
          <p className="text-md text-gray-400">
            Pagá en efectivo en recepción o por transferencia{transferencia ? " y mandá el comprobante desde tu cuenta" : ""}.
          </p>
        </div>

        {elegido && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setElegido(null)}>
            <div
              className="animate-fade-in relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-[#1f1f1f] text-white shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button className="absolute right-4 top-4 text-white transition hover:text-red-600" onClick={() => setElegido(null)} aria-label="Cerrar">
                <FaTimes size={20} />
              </button>
              <div className="p-6">
                <h3 className="mb-1 text-3xl font-bold text-red-500">{elegido.nombre}</h3>
                <p className="text-2xl font-semibold">
                  {formatoPesos(elegido.precio)} <span className="text-sm font-normal text-gray-400">· {textoDuracion(elegido)}</span>
                </p>
                {elegido.descripcion && <p className="mt-2 text-gray-300">{elegido.descripcion}</p>}
                {elegido.beneficios.length > 0 && (
                  <ul className="mt-4 space-y-2 text-gray-300">
                    {elegido.beneficios.map((b, i) => (
                      <li key={i} className="flex gap-2">
                        <Check size={18} className="mt-0.5 shrink-0 text-red-500" /> {b}
                      </li>
                    ))}
                  </ul>
                )}

                {transferencia && datosPago && (
                  <div className="mt-6 rounded-xl border border-white/10 bg-black/20 p-4">
                    <p className="mb-1 flex items-center gap-2 font-semibold">
                      <Landmark size={18} className="text-red-500" /> Pagá por transferencia
                    </p>
                    <DatosTransferencia datos={datosPago} monto={formatoPesos(elegido.precio)} />
                    <p className="mt-3 text-sm text-gray-400">
                      ¿Ya sos socio?{" "}
                      <Link href={`/login?ir=${encodeURIComponent(`/dashboard/user/pagar?plan=${elegido.id}`)}`} className="font-semibold text-red-400 hover:underline">
                        Entrá con tu DNI y mandá el comprobante
                      </Link>
                      . Si sos nuevo, mandalo por WhatsApp.
                    </p>
                  </div>
                )}

                <div className="mt-6 text-center">
                  <a
                    href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`¡Hola! 👋 Estoy interesado/a en el plan *${elegido.nombre}* (${formatoPesos(elegido.precio)}) 💪🔥. Me gustaría obtener más información.`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center rounded-lg bg-green-600 px-6 py-3 font-semibold text-white transition hover:bg-green-700"
                  >
                    <FaWhatsapp className="mr-2" /> ¡Comenzá hoy!
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default Membership;
