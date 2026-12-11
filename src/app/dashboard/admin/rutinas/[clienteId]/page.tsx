"use client";
// El administrador arma la rutina de un cliente sin salir de su panel.

import { useParams } from "next/navigation";
import EditorRutina from "@/app/components/panel/EditorRutina";

export default function RutinaClienteAdmin() {
  const { clienteId } = useParams<{ clienteId: string }>();
  return <EditorRutina endpoint={`/api/trainer/rutinas/${clienteId}`} volver={{ href: "/dashboard/admin/rutinas", label: "Volver a rutinas" }} />;
}
