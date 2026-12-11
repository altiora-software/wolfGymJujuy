"use client";
// Editor de la rutina semanal de un alumno (entrenadores y administrador).

import { useParams } from "next/navigation";
import EditorRutina from "@/app/components/panel/EditorRutina";

export default function RutinaAlumno() {
  const { clienteId } = useParams<{ clienteId: string }>();
  return <EditorRutina endpoint={`/api/trainer/rutinas/${clienteId}`} volver={{ href: "/dashboard/trainer", label: "Volver a alumnos" }} />;
}
