"use client";

import ListaAlumnos from "@/app/components/panel/ListaAlumnos";

export default function RutinasAdmin() {
  return <ListaAlumnos base="/dashboard/admin/rutinas" plantillas="/dashboard/admin/plantillas" />;
}
