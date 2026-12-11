"use client";
// Datos para transferir (alias, CBU, titular...) con botón para copiar cada uno.
// Lo usan el panel del cliente, la vista previa del admin y la web.

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { cx } from "./ui";

export type DatosPagoVista = {
  pagoAlias: string;
  pagoCbu: string;
  pagoTitular: string;
  pagoBanco: string;
  pagoCuit: string;
  pagoNota: string;
  whatsapp: string;
};

export const hayDatosTransferencia = (d: DatosPagoVista | null | undefined) => !!d && !!(d.pagoAlias || d.pagoCbu);

/** CBU en grupos para que sea fácil de leer: 0000003 1 00012345678901 → espaciado de a 4. */
const formatoCbu = (cbu: string) => cbu.replace(/(\d{4})(?=\d)/g, "$1 ");
const formatoCuit = (c: string) => (c.length === 11 ? `${c.slice(0, 2)}-${c.slice(2, 10)}-${c.slice(10)}` : c);

function Fila({ etiqueta, valor, copiar, grande }: { etiqueta: string; valor: string; copiar?: string; grande?: boolean }) {
  const [copiado, setCopiado] = useState(false);
  const copiarTexto = async () => {
    try {
      await navigator.clipboard.writeText(copiar ?? valor);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    } catch {
      /* sin permiso para copiar: no pasa nada, el dato está a la vista */
    }
  };
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <div className="min-w-0">
        <p className="text-xs uppercase tracking-wider text-neutral-500">{etiqueta}</p>
        <p className={cx("break-all font-semibold text-white", grande ? "text-lg" : "text-sm")}>{valor}</p>
      </div>
      {copiar !== undefined && (
        <button
          type="button"
          onClick={copiarTexto}
          className={cx(
            "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold ring-1 transition",
            copiado ? "bg-emerald-500/10 text-emerald-300 ring-emerald-500/30" : "bg-white/5 text-neutral-200 ring-white/10 hover:bg-white/10"
          )}
        >
          {copiado ? <Check size={14} /> : <Copy size={14} />}
          {copiado ? "Copiado" : "Copiar"}
        </button>
      )}
    </div>
  );
}

export default function DatosTransferencia({ datos, monto }: { datos: DatosPagoVista; monto?: string }) {
  if (!hayDatosTransferencia(datos)) {
    return <p className="text-sm text-neutral-400">El gimnasio todavía no cargó los datos para transferir. Consultá en recepción.</p>;
  }
  return (
    <div className="divide-y divide-white/5">
      {monto && <Fila etiqueta="Monto a transferir" valor={monto} copiar={monto.replace(/\D/g, "")} grande />}
      {datos.pagoAlias && <Fila etiqueta="Alias" valor={datos.pagoAlias} copiar={datos.pagoAlias} grande />}
      {datos.pagoCbu && <Fila etiqueta="CBU / CVU" valor={formatoCbu(datos.pagoCbu)} copiar={datos.pagoCbu} />}
      {datos.pagoTitular && <Fila etiqueta="Titular" valor={datos.pagoTitular} />}
      {datos.pagoBanco && <Fila etiqueta="Banco / billetera" valor={datos.pagoBanco} />}
      {datos.pagoCuit && <Fila etiqueta="CUIT / CUIL" valor={formatoCuit(datos.pagoCuit)} copiar={datos.pagoCuit} />}
    </div>
  );
}
