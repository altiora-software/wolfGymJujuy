"use client";
// Mi progreso: lo que el cliente fue marcando como hecho y cómo evoluciona su peso.

import { Cargando, MensajeError, PageHeader } from "@/app/components/panel/ui";
import { useApi } from "@/app/components/panel/useApi";
import ProgresoVista, { type DatosProgreso } from "@/app/components/panel/ProgresoVista";

export default function MiProgreso() {
  const { data, cargando, error } = useApi<DatosProgreso>("/api/user/progreso");
  return (
    <>
      <PageHeader titulo="Mi progreso" descripcion="Tus semanas de entrenamiento y cómo vas subiendo de peso en cada ejercicio." />
      <MensajeError>{error}</MensajeError>
      {cargando && !data ? <Cargando /> : data && <ProgresoVista datos={data} />}
    </>
  );
}
