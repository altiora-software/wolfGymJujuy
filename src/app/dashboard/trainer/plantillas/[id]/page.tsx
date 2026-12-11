"use client";
// Crear ("nueva") o editar una plantilla de rutina.

import { useParams } from "next/navigation";
import EditorRutina from "@/app/components/panel/EditorRutina";

export default function EditarPlantilla() {
  const { id } = useParams<{ id: string }>();
  return (
    <EditorRutina
      key={id}
      endpoint={`/api/plantillas/${id}`}
      volver={{ href: "/dashboard/trainer/plantillas", label: "Volver a plantillas" }}
      plantilla={{ base: "/dashboard/trainer/plantillas" }}
    />
  );
}
