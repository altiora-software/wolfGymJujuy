"use client";

import ListaAlumnos from "@/app/components/panel/ListaAlumnos";

export default function TrainerHome() {
  return <ListaAlumnos base="/dashboard/trainer/rutinas" plantillas="/dashboard/trainer/plantillas" />;
}
