"use client";

import { useState } from "react";
import { Card, Cargando, MensajeError, PageHeader, Tabla, Vacio, claseInput } from "@/app/components/panel/ui";
import { useApi } from "@/app/components/panel/useApi";
import RevisionComprobantes from "@/app/components/panel/RevisionComprobantes";
import { fechaAInput, formatoFecha, formatoPesos } from "@/lib/membresia";

type Pago = {
  id: string;
  fechaPago: string;
  inicioMembresia: string;
  finMembresia: string;
  monto: number | null;
  metodo: string | null;
  plan: { nombre: string } | null;
  user: { id: string; name: string; dni: string | null };
};

function rangoMes(mes: string) {
  const [a, m] = mes.split("-").map(Number);
  const ultimo = new Date(Date.UTC(a, m, 0)).getUTCDate();
  return { desde: `${mes}-01`, hasta: `${mes}-${String(ultimo).padStart(2, "0")}` };
}

export default function PagosAdmin() {
  const [mes, setMes] = useState(fechaAInput(new Date()).slice(0, 7));
  const { desde, hasta } = rangoMes(mes);
  const { data, cargando, error, recargar } = useApi<{ pagos: Pago[]; total: number }>(`/api/admin/pagos?desde=${desde}&hasta=${hasta}`);

  const porMetodo = (data?.pagos ?? []).reduce<Record<string, number>>((acc, p) => {
    const k = p.metodo || "Sin especificar";
    acc[k] = (acc[k] ?? 0) + (p.monto ?? 0);
    return acc;
  }, {});
  const porPlan = (data?.pagos ?? []).reduce<Record<string, { total: number; cantidad: number }>>((acc, p) => {
    const k = p.plan?.nombre || "Sin plan";
    acc[k] = { total: (acc[k]?.total ?? 0) + (p.monto ?? 0), cantidad: (acc[k]?.cantidad ?? 0) + 1 };
    return acc;
  }, {});

  return (
    <>
      <PageHeader
        titulo="Pagos y cuotas"
        descripcion="Comprobantes de transferencia para revisar y lo cobrado en el mes. Para cobrar en el mostrador, andá a Clientes."
        acciones={<input type="month" value={mes} onChange={(e) => setMes(e.target.value)} className={claseInput} />}
      />
      <div className="mb-6">
        <RevisionComprobantes onCambio={recargar} />
      </div>
      <MensajeError>{error}</MensajeError>
      {cargando && !data ? (
        <Cargando />
      ) : data ? (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-3">
            <Card titulo="Total cobrado">
              <p className="text-3xl font-bold tabular-nums">{formatoPesos(data.total)}</p>
              <p className="mt-1 text-xs text-neutral-500">{data.pagos.length} pagos</p>
            </Card>
            <Card titulo="Por medio de pago" className="md:col-span-2">
              {Object.keys(porMetodo).length === 0 ? (
                <p className="text-sm text-neutral-500">Sin pagos en este mes.</p>
              ) : (
                <div className="flex flex-wrap gap-6">
                  {Object.entries(porMetodo).map(([k, v]) => (
                    <div key={k}>
                      <p className="text-xs text-neutral-500">{k}</p>
                      <p className="text-lg font-semibold tabular-nums">{formatoPesos(v)}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
          {Object.keys(porPlan).length > 0 && (
            <Card titulo="Por plan">
              <div className="flex flex-wrap gap-6">
                {Object.entries(porPlan)
                  .sort((a, b) => b[1].total - a[1].total)
                  .map(([k, v]) => (
                    <div key={k}>
                      <p className="text-xs text-neutral-500">
                        {k} · {v.cantidad} {v.cantidad === 1 ? "pago" : "pagos"}
                      </p>
                      <p className="text-lg font-semibold tabular-nums">{formatoPesos(v.total)}</p>
                    </div>
                  ))}
              </div>
            </Card>
          )}
          {data.pagos.length === 0 ? (
            <Vacio titulo="No hay pagos en este mes" />
          ) : (
            <Tabla columnas={["Fecha", "Cliente", "Plan", "Período", "Medio", "Monto"]}>
              {data.pagos.map((p) => (
                <tr key={p.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 tabular-nums text-neutral-300">{formatoFecha(p.fechaPago)}</td>
                  <td className="px-4 py-3">
                    <p className="text-white">{p.user.name}</p>
                    <p className="text-xs text-neutral-500">{p.user.dni ? `DNI ${p.user.dni}` : ""}</p>
                  </td>
                  <td className="px-4 py-3 text-neutral-300">{p.plan?.nombre || "—"}</td>
                  <td className="px-4 py-3 text-neutral-300">
                    {formatoFecha(p.inicioMembresia)} al {formatoFecha(p.finMembresia)}
                  </td>
                  <td className="px-4 py-3 text-neutral-400">{p.metodo || "—"}</td>
                  <td className="px-4 py-3 font-semibold tabular-nums">{formatoPesos(p.monto)}</td>
                </tr>
              ))}
            </Tabla>
          )}
        </div>
      ) : null}
    </>
  );
}
