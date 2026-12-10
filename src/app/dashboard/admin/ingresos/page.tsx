"use client";

import { useState } from "react";
import { Badge, Cargando, MensajeError, PageHeader, Tabla, Vacio, claseInput } from "@/app/components/panel/ui";
import { useApi } from "@/app/components/panel/useApi";
import { fechaAInput, formatoHora } from "@/lib/membresia";

type Asistencia = { id: string; fecha: string; user: { id: string; name: string; dni: string | null; role: string } };

export default function IngresosAdmin() {
  const [fecha, setFecha] = useState(fechaAInput(new Date()));
  const { data, cargando, error } = useApi<{ asistencias: Asistencia[] }>(`/api/admin/asistencias?fecha=${fecha}`);
  const lista = data?.asistencias ?? [];

  return (
    <>
      <PageHeader
        titulo="Ingresos"
        descripcion="Quién marcó su DNI en la entrada."
        acciones={<input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className={claseInput} />}
      />
      <MensajeError>{error}</MensajeError>
      {cargando && !data ? (
        <Cargando />
      ) : lista.length === 0 ? (
        <Vacio titulo="No hubo ingresos ese día" />
      ) : (
        <>
          <p className="mb-3 text-sm text-neutral-400">{lista.length} ingresos</p>
          <Tabla columnas={["Hora", "Persona", "DNI", "Tipo"]}>
            {lista.map((a) => (
              <tr key={a.id} className="hover:bg-white/[0.02]">
                <td className="px-4 py-3 tabular-nums text-neutral-300">{formatoHora(a.fecha)}</td>
                <td className="px-4 py-3 text-white">{a.user.name}</td>
                <td className="px-4 py-3 tabular-nums text-neutral-400">{a.user.dni ?? "—"}</td>
                <td className="px-4 py-3">{a.user.role === "TRAINER" ? <Badge tono="azul">Entrenador</Badge> : <Badge>Cliente</Badge>}</td>
              </tr>
            ))}
          </Tabla>
        </>
      )}
    </>
  );
}
