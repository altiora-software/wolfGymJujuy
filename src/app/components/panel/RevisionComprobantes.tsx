"use client";
// Comprobantes de transferencia que mandan los clientes: el admin los mira, aprueba o rechaza.

import { useState } from "react";
import { Check, ExternalLink, FileCheck2, FileText, X } from "lucide-react";
import { Badge, Boton, Campo, Card, Cargando, MensajeError, Modal, claseInput, cx } from "./ui";
import { enviar, useApi } from "./useApi";
import { fechaAInput, fechaDesdeInput, finSegunPlan, formatoFecha, formatoHora, formatoPesos, inicioSugerido, textoDuracion } from "@/lib/membresia";

export type Comprobante = {
  id: string;
  planId: string | null;
  planNombre: string;
  monto: number;
  nota: string | null;
  estado: "PENDIENTE" | "APROBADO" | "RECHAZADO";
  motivo: string | null;
  createdAt: string;
  revisadoAt: string | null;
  plan: { duracion: number; unidad: string } | null;
  user: { id: string; name: string; dni: string | null; telefono: string | null; pagos: { finMembresia: string }[] };
};

const PESTANAS = [
  { estado: "PENDIENTE", texto: "Por revisar" },
  { estado: "APROBADO", texto: "Aprobados" },
  { estado: "RECHAZADO", texto: "Rechazados" },
] as const;

export default function RevisionComprobantes({ onCambio }: { onCambio?: () => void }) {
  const [estado, setEstado] = useState<(typeof PESTANAS)[number]["estado"]>("PENDIENTE");
  const { data, cargando, error, recargar } = useApi<{ comprobantes: Comprobante[] }>(`/api/admin/comprobantes?estado=${estado}`);
  const [abierto, setAbierto] = useState<Comprobante | null>(null);

  const lista = data?.comprobantes ?? [];

  return (
    <Card
      titulo="Comprobantes de transferencia"
      accion={
        <div className="flex gap-1 rounded-xl bg-white/[0.03] p-1">
          {PESTANAS.map((p) => (
            <button
              key={p.estado}
              onClick={() => setEstado(p.estado)}
              className={cx("rounded-lg px-3 py-1 text-xs font-semibold transition", estado === p.estado ? "bg-red-600 text-white" : "text-neutral-400 hover:text-white")}
            >
              {p.texto}
            </button>
          ))}
        </div>
      }
    >
      <MensajeError>{error}</MensajeError>
      {cargando && !data ? (
        <Cargando />
      ) : lista.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-neutral-500">
          <FileCheck2 size={16} />
          {estado === "PENDIENTE" ? "No hay comprobantes esperando. Cuando un cliente pague por transferencia, aparece acá." : "No hay comprobantes en esta lista."}
        </p>
      ) : (
        <ul className="divide-y divide-white/5">
          {lista.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-medium text-white">
                  {c.user.name}
                  {c.user.dni && <span className="ml-2 text-xs text-neutral-500">DNI {c.user.dni}</span>}
                </p>
                <p className="text-xs text-neutral-400">
                  {c.planNombre} · <span className="font-semibold tabular-nums text-neutral-200">{formatoPesos(c.monto)}</span> · enviado el {formatoFecha(c.createdAt)} {formatoHora(c.createdAt)}
                </p>
                {c.nota && <p className="mt-1 text-xs italic text-neutral-500">“{c.nota}”</p>}
                {c.estado === "RECHAZADO" && c.motivo && <p className="mt-1 text-xs text-red-300">Motivo: {c.motivo}</p>}
              </div>
              {c.estado === "PENDIENTE" ? (
                <Boton tamano="sm" onClick={() => setAbierto(c)}>
                  Revisar
                </Boton>
              ) : (
                <>
                  <Badge tono={c.estado === "APROBADO" ? "verde" : "rojo"}>{c.estado === "APROBADO" ? "Aprobado" : "Rechazado"}</Badge>
                  <a href={`/api/comprobantes/${c.id}`} target="_blank" rel="noreferrer" className="text-xs text-neutral-400 hover:text-white hover:underline">
                    Ver archivo
                  </a>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {abierto && (
        <RevisarComprobante
          comprobante={abierto}
          onCerrar={() => setAbierto(null)}
          onListo={() => {
            setAbierto(null);
            recargar();
            onCambio?.();
          }}
        />
      )}
    </Card>
  );
}

function RevisarComprobante({ comprobante: c, onCerrar, onListo }: { comprobante: Comprobante; onCerrar: () => void; onListo: () => void }) {
  const desde = inicioSugerido(c.user.pagos);
  const [inicio, setInicio] = useState(fechaAInput(desde));
  const [fin, setFin] = useState(fechaAInput(finSegunPlan(desde, c.plan)));
  const [monto, setMonto] = useState(String(c.monto));
  const [motivo, setMotivo] = useState("");
  const [rechazando, setRechazando] = useState(false);
  const [esPdf, setEsPdf] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const url = `/api/comprobantes/${c.id}`;

  const cambiarInicio = (v: string) => {
    setInicio(v);
    if (v) setFin(fechaAInput(finSegunPlan(fechaDesdeInput(v), c.plan)));
  };

  const responder = async (cuerpo: object) => {
    setGuardando(true);
    setError(null);
    try {
      await enviar(`/api/admin/comprobantes/${c.id}`, "PUT", cuerpo);
      onListo();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal abierto onCerrar={onCerrar} titulo={`Comprobante de ${c.user.name}`} descripcion={`${c.planNombre} · ${formatoPesos(c.monto)}${c.plan ? ` · ${textoDuracion(c.plan)}` : ""}`} ancho="max-w-3xl">
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <div className="overflow-hidden rounded-xl border border-white/10 bg-black/40">
            {esPdf ? (
              <div className="flex flex-col items-center gap-3 p-10 text-center text-sm text-neutral-300">
                <FileText size={40} className="text-red-400" />
                Es un PDF.
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={url} alt="Comprobante" className="max-h-[60vh] w-full object-contain" onError={() => setEsPdf(true)} />
            )}
          </div>
          <a href={url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-xs text-neutral-400 hover:text-white">
            <ExternalLink size={14} /> Abrir en otra pestaña
          </a>
          {c.nota && <p className="mt-3 rounded-xl bg-white/[0.03] p-3 text-sm text-neutral-300">“{c.nota}”</p>}
        </div>

        <div className="space-y-4">
          {!rechazando ? (
            <>
              <p className="text-sm text-neutral-400">Fijate que el monto haya entrado en la cuenta. Al aprobar se registra el pago y la cuota queda renovada.</p>
              <Campo etiqueta="Monto recibido">
                <input type="number" min={0} step="any" value={monto} onChange={(e) => setMonto(e.target.value)} className={claseInput} />
              </Campo>
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo etiqueta="Desde">
                  <input type="date" required value={inicio} onChange={(e) => cambiarInicio(e.target.value)} className={claseInput} />
                </Campo>
                <Campo etiqueta="Hasta">
                  <input type="date" required value={fin} onChange={(e) => setFin(e.target.value)} className={claseInput} />
                </Campo>
              </div>
              <MensajeError>{error}</MensajeError>
              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <Boton variante="peligro" onClick={() => setRechazando(true)}>
                  <X size={16} /> Rechazar
                </Boton>
                <Boton
                  cargando={guardando}
                  disabled={!inicio || !fin || monto === ""}
                  onClick={() => responder({ accion: "aprobar", inicioMembresia: inicio, finMembresia: fin, monto: Number(monto) })}
                >
                  <Check size={16} /> Aprobar y renovar cuota
                </Boton>
              </div>
            </>
          ) : (
            <>
              <Campo etiqueta="¿Por qué lo rechazás?" ayuda="Opcional. El cliente lo ve en su cuenta.">
                <textarea
                  rows={3}
                  maxLength={200}
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                  className={claseInput}
                  placeholder="Ej: el monto no coincide, no se ve bien la imagen..."
                />
              </Campo>
              <MensajeError>{error}</MensajeError>
              <div className="flex justify-end gap-2">
                <Boton variante="secundario" onClick={() => setRechazando(false)}>
                  Volver
                </Boton>
                <Boton variante="peligro" cargando={guardando} onClick={() => responder({ accion: "rechazar", motivo })}>
                  Rechazar comprobante
                </Boton>
              </div>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
