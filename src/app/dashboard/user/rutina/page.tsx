"use client";
// Rutina libre: el cliente arma su propia rutina semanal, sin entrenador.

import EditorRutina from "@/app/components/panel/EditorRutina";

export default function MiRutina() {
  return <EditorRutina endpoint="/api/user/rutina" volver={{ href: "/dashboard/user", label: "Volver a mi entrenamiento" }} propia />;
}
