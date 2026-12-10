"use client";

import { useState } from "react";
import { Badge, Cargando, MensajeError, PageHeader, Tabla, Vacio, claseInput } from "@/app/components/panel/ui";
import { useApi } from "@/app/components/panel/useApi";
import { fechaAInput, formatoHora } from "@/lib/membresia";

type Asistencia = { id: string; fecha: string; salida: string | null; user: { id: string; name: string; dni: string | null; role: string } };

function tiempo(desde: string, hasta: string) {
  const min = Math.max(1, Math.round((new Date(hasta).getTime() - new Date(desde).getTime()) / 60000));
  const h = Math.floor(min / 60);
  return h ? `${h} h ${String(min % 60).padStart(2, "0")} min` : `${min} min`;
}

export default function IngresosAdmin() {
  const [fecha, setFecha] = useState(fechaAInput(new Date()));
  const { data, cargando, error } = useApi<{ asistencias: Asistencia[] }>(`/api/admin/asistencias?fecha=${fecha}`);
  const lista = data?.asistencias ?? [];
  const conSalida = lista.some((a) => a.salida);
  const personas = new Set(lista.map((a) => a.user.id)).size;
  const adentro = lista.filter((a) => !a.salida).length;

  return (
    <>
      <PageHeader
        titulo="Ingresos"
        descripcion="Quién marcó su DNI en la entrada (y la salida, si está activado)."
        acciones={<input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className={claseInput} />}
      />
      <MensajeError>{error}</MensajeError>
      {cargando && !data ? (
        <Cargando />
      ) : lista.length === 0 ? (
        <Vacio titulo="No hubo ingresos ese día" />
      ) : (
        <>
          <p className="mb-3 text-sm text-neutral-400">
            {lista.length} {lista.length === 1 ? "ingreso" : "ingresos"} de {personas} {personas === 1 ? "persona" : "personas"}
            {conSalida && ` · ${adentro} sin marcar salida`}
          </p>
          <Tabla columnas={conSalida ? ["Entrada", "Salida", "Tiempo", "Persona", "DNI", "Tipo"] : ["Hora", "Persona", "DNI", "Tipo"]}>
            {lista.map((a) => (
              <tr key={a.id} className="hover:bg-white/[0.02]">
                <td className="px-4 py-3 tabular-nums text-neutral-300">{formatoHora(a.fecha)}</td>
                {conSalida && (
                  <>
                    <td className="px-4 py-3 tabular-nums text-neutral-300">{a.salida ? formatoHora(a.salida) : <Badge tono="verde">Adentro</Badge>}</td>
                    <td className="px-4 py-3 tabular-nums text-neutral-400">{a.salida ? tiempo(a.fecha, a.salida) : "—"}</td>
                  </>
                )}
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
