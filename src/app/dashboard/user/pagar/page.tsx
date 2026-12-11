"use client";
// El cliente elige un plan, ve los datos para transferir y manda el comprobante.

import { Suspense, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarClock, Check, CheckCircle2, Clock, FileText, ImageUp, Landmark, MessageCircle, Star, Upload, XCircle } from "lucide-react";
import { Badge, BadgeCuota, Boton, Campo, Card, Cargando, MensajeError, PageHeader, Vacio, claseInput, cx } from "@/app/components/panel/ui";
import { enviar, useApi } from "@/app/components/panel/useApi";
import DatosTransferencia, { hayDatosTransferencia, type DatosPagoVista } from "@/app/components/panel/DatosTransferencia";
import { formatoFecha, formatoPesos, textoDuracion, textoVencimiento, type EstadoCuota } from "@/lib/membresia";

type Plan = { id: string; nombre: string; precio: number; duracion: number; unidad: string; descripcion: string | null; beneficios: string[]; destacado: boolean };
type Comprobante = { id: string; planNombre: string; monto: number; nota: string | null; estado: "PENDIENTE" | "APROBADO" | "RECHAZADO"; motivo: string | null; createdAt: string };
type Me = { cuota: { estado: EstadoCuota; vence: string | null; diasRestantes: number | null } };

const MAX_PDF = 3 * 1024 * 1024;

/** Achica una foto del comprobante (lado mayor 1600 px) sin que deje de leerse. */
async function prepararImagen(archivo: File): Promise<string> {
  const url = URL.createObjectURL(archivo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const escala = Math.min(1, 1600 / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * escala);
    canvas.height = Math.round(img.height * escala);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff"; // las capturas PNG con transparencia quedan legibles
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

const leerComoDataUrl = (archivo: File) =>
  new Promise<string>((ok, mal) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => mal(new Error("No se pudo leer el archivo."));
    r.readAsDataURL(archivo);
  });

export default function PaginaPagar() {
  return (
    <Suspense fallback={<Cargando />}>
      <Pagar />
    </Suspense>
  );
}

function Pagar() {
  const params = useSearchParams();
  const planes = useApi<{ planes: Plan[]; datosPago: DatosPagoVista }>("/api/planes");
  const me = useApi<Me>("/api/user/me");
  const comprobantes = useApi<{ comprobantes: Comprobante[] }>("/api/user/comprobantes");
  const [planId, setPlanId] = useState<string | null>(params.get("plan"));
  const pasoTransferir = useRef<HTMLDivElement>(null);

  const elegirPlan = (id: string) => {
    setPlanId(id);
    // En el celular los datos quedan abajo de la lista: lo llevamos directo
    if (window.innerWidth < 1024) setTimeout(() => pasoTransferir.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };

  if (planes.cargando && !planes.data) return <Cargando />;
  if (planes.error || !planes.data) return <MensajeError>{planes.error}</MensajeError>;

  const { datosPago } = planes.data;
  const lista = planes.data.planes;
  const plan = lista.find((p) => p.id === planId) ?? null;
  const pendiente = comprobantes.data?.comprobantes.find((c) => c.estado === "PENDIENTE");
  const cuota = me.data?.cuota;

  return (
    <>
      <PageHeader titulo="Pagar mi cuota" descripcion="Elegí tu plan, transferí y mandanos el comprobante. Cuando lo aprobamos, tu cuota se renueva sola." />

      {cuota && (
        <div
          className={cx(
            "mb-6 flex flex-wrap items-center gap-3 rounded-2xl border p-4 text-sm",
            cuota.estado === "al_dia" ? "border-emerald-500/20 bg-emerald-500/5 text-emerald-200" : cuota.estado === "por_vencer" ? "border-amber-500/30 bg-amber-500/10 text-amber-200" : "border-red-500/30 bg-red-500/10 text-red-200"
          )}
        >
          <CalendarClock size={20} className="shrink-0" />
          <span className="flex-1">
            {cuota.estado === "al_dia" ? `Tu cuota está al día hasta el ${formatoFecha(cuota.vence)}. Si pagás ahora, el nuevo período arranca cuando termine.` : textoVencimiento(cuota.diasRestantes)}
          </span>
          <BadgeCuota estado={cuota.estado} diasRestantes={cuota.diasRestantes} />
        </div>
      )}

      {pendiente && (
        <div className="mb-6 flex items-center gap-3 rounded-2xl border border-sky-500/30 bg-sky-500/10 p-4 text-sm text-sky-200">
          <Clock size={20} className="shrink-0" />
          Ya mandaste un comprobante de {pendiente.planNombre} ({formatoPesos(pendiente.monto)}). Lo estamos revisando, no hace falta que lo mandes de nuevo.
        </div>
      )}

      {lista.length === 0 ? (
        <Vacio titulo="Todavía no hay planes para pagar online" descripcion="Consultá en recepción cómo renovar tu cuota." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-neutral-400">1. Elegí tu plan</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {lista.map((p) => {
                const elegido = p.id === planId;
                return (
                  <button
                    key={p.id}
                    onClick={() => elegirPlan(p.id)}
                    className={cx(
                      "relative rounded-2xl border p-4 text-left transition",
                      elegido ? "border-red-500/70 bg-red-600/10 ring-1 ring-red-500/40" : "border-white/5 bg-neutral-900/80 hover:border-white/15"
                    )}
                  >
                    {p.destacado && (
                      <span className="absolute right-3 top-3">
                        <Badge tono="rojo">
                          <Star size={12} /> Más elegido
                        </Badge>
                      </span>
                    )}
                    <p className="font-semibold text-white">{p.nombre}</p>
                    <p className="text-xs text-neutral-500">{textoDuracion(p)}</p>
                    <p className="mt-2 text-2xl font-extrabold tabular-nums text-white">{formatoPesos(p.precio)}</p>
                    {p.descripcion && <p className="mt-1 text-xs text-neutral-400">{p.descripcion}</p>}
                    {elegido && (
                      <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-red-300">
                        <Check size={14} /> Elegido
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div ref={pasoTransferir} className="scroll-mt-20 space-y-6 lg:col-span-2">
            <Card titulo="2. Transferí">
              {!plan ? (
                <p className="text-sm text-neutral-500">Elegí un plan para ver el monto.</p>
              ) : (
                <>
                  <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
                    <Landmark size={18} className="text-red-400" /> {plan.nombre}
                  </div>
                  {datosPago.pagoNota && <p className="mb-2 text-sm text-neutral-400">{datosPago.pagoNota}</p>}
                  <DatosTransferencia datos={datosPago} monto={formatoPesos(plan.precio)} />
                </>
              )}
            </Card>
            {plan && hayDatosTransferencia(datosPago) && (
              <EnviarComprobante
                plan={plan}
                whatsapp={datosPago.whatsapp}
                onEnviado={() => {
                  comprobantes.recargar();
                }}
              />
            )}
          </div>
        </div>
      )}

      <MisComprobantes lista={comprobantes.data?.comprobantes ?? []} />
    </>
  );
}

function EnviarComprobante({ plan, whatsapp, onEnviado }: { plan: Plan; whatsapp: string; onEnviado: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [archivo, setArchivo] = useState<{ dataUrl: string; nombre: string; pdf: boolean } | null>(null);
  const [nota, setNota] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [preparando, setPreparando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  const elegir = async (f: File | undefined) => {
    if (!f) return;
    setError(null);
    setPreparando(true);
    try {
      if (f.type === "application/pdf") {
        if (f.size > MAX_PDF) throw new Error("El PDF pesa más de 3 MB. Mandá una captura de pantalla.");
        setArchivo({ dataUrl: await leerComoDataUrl(f), nombre: f.name, pdf: true });
      } else if (f.type.startsWith("image/")) {
        setArchivo({ dataUrl: await prepararImagen(f), nombre: f.name, pdf: false });
      } else {
        throw new Error("Subí una foto, una captura o un PDF del comprobante.");
      }
    } catch (e) {
      setError((e as Error).message || "No se pudo leer el archivo. Probá con una captura de pantalla.");
    } finally {
      setPreparando(false);
      if (input.current) input.current.value = "";
    }
  };

  const mandar = async () => {
    if (!archivo) return;
    setEnviando(true);
    setError(null);
    try {
      await enviar("/api/user/comprobantes", "POST", { planId: plan.id, archivo: archivo.dataUrl, nota: nota || undefined });
      setEnviado(true);
      setArchivo(null);
      setNota("");
      onEnviado();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  if (enviado) {
    return (
      <Card>
        <div className="flex flex-col items-center gap-2 py-4 text-center">
          <CheckCircle2 size={40} className="text-emerald-400" />
          <p className="font-semibold text-white">¡Comprobante enviado!</p>
          <p className="text-sm text-neutral-400">Lo revisamos y tu cuota se renueva sola. Vas a ver el estado acá abajo.</p>
          <Boton variante="secundario" tamano="sm" onClick={() => setEnviado(false)} className="mt-2">
            Mandar otro
          </Boton>
        </div>
      </Card>
    );
  }

  return (
    <Card titulo="3. Mandá el comprobante">
      <input ref={input} type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => elegir(e.target.files?.[0])} />
      {!archivo ? (
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={preparando}
          className="flex w-full flex-col items-center gap-2 rounded-xl border border-dashed border-white/15 p-6 text-center text-sm text-neutral-300 transition hover:border-red-500/50 hover:bg-white/[0.02]"
        >
          <ImageUp size={28} className="text-red-400" />
          {preparando ? "Preparando..." : "Tocá para subir la captura o el PDF"}
          <span className="text-xs text-neutral-500">Foto, captura de pantalla o PDF (máx. 3 MB)</span>
        </button>
      ) : (
        <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
          {archivo.pdf ? (
            <FileText size={40} className="shrink-0 text-red-400" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={archivo.dataUrl} alt="Vista previa" className="h-16 w-16 shrink-0 rounded-lg object-cover" />
          )}
          <span className="min-w-0 flex-1 truncate text-sm text-neutral-200">{archivo.nombre}</span>
          <Boton variante="fantasma" tamano="sm" onClick={() => input.current?.click()}>
            Cambiar
          </Boton>
        </div>
      )}
      <div className="mt-4">
        <Campo etiqueta="Nota" ayuda="Opcional. Ej: lo pagó mi mamá desde su cuenta.">
          <input maxLength={300} value={nota} onChange={(e) => setNota(e.target.value)} className={claseInput} />
        </Campo>
      </div>
      <div className="mt-3">
        <MensajeError>{error}</MensajeError>
      </div>
      <Boton onClick={mandar} cargando={enviando} disabled={!archivo || preparando} className="mt-4 w-full">
        <Upload size={16} /> Enviar comprobante de {formatoPesos(plan.precio)}
      </Boton>
      {whatsapp && (
        <a
          href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`¡Hola! Te hago la consulta por el pago del plan ${plan.nombre}.`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 flex items-center justify-center gap-1.5 text-xs text-neutral-400 hover:text-white"
        >
          <MessageCircle size={14} /> ¿Dudas? Escribinos por WhatsApp
        </a>
      )}
    </Card>
  );
}

const ESTADOS = {
  PENDIENTE: { texto: "En revisión", tono: "azul" as const, icono: Clock },
  APROBADO: { texto: "Aprobado", tono: "verde" as const, icono: CheckCircle2 },
  RECHAZADO: { texto: "Rechazado", tono: "rojo" as const, icono: XCircle },
};

function MisComprobantes({ lista }: { lista: Comprobante[] }) {
  if (lista.length === 0) return null;
  return (
    <Card titulo="Mis comprobantes" className="mt-6">
      <ul className="divide-y divide-white/5">
        {lista.map((c) => {
          const e = ESTADOS[c.estado];
          return (
            <li key={c.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
              <div className="min-w-0 flex-1">
                <p className="text-neutral-200">
                  {c.planNombre} · <span className="font-semibold tabular-nums">{formatoPesos(c.monto)}</span>
                </p>
                <p className="text-xs text-neutral-500">Enviado el {formatoFecha(c.createdAt)}</p>
                {c.estado === "RECHAZADO" && (
                  <p className="mt-1 text-xs text-red-300">{c.motivo ? `Motivo: ${c.motivo}` : "Consultá en recepción o mandá uno nuevo."}</p>
                )}
              </div>
              <a href={`/api/comprobantes/${c.id}`} target="_blank" rel="noreferrer" className="text-xs text-neutral-400 hover:text-white hover:underline">
                Ver
              </a>
              <Badge tono={e.tono}>
                <e.icono size={12} /> {e.texto}
              </Badge>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
