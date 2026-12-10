"use client";

import { ArrowLeft, Users } from "lucide-react";
import PanelShell, { type ItemNav } from "@/app/components/panel/PanelShell";
import { useApi } from "@/app/components/panel/useApi";

export default function TrainerLayout({ children }: { children: React.ReactNode }) {
  const { data } = useApi<{ sesion: { role: string } }>("/api/auth/sesion");
  const esAdmin = data?.sesion.role === "ADMIN";

  const items: ItemNav[] = [
    { href: "/dashboard/trainer", label: "Alumnos y rutinas", icono: Users },
    ...(esAdmin ? [{ href: "/dashboard/admin", label: "Volver a administración", icono: ArrowLeft, exacto: true }] : []),
  ];

  return (
    <PanelShell seccion={esAdmin ? "Rutinas" : "Entrenadores"} items={items}>
      {children}
    </PanelShell>
  );
}
