"use client";

import { ClipboardList, CreditCard, Home, LayoutTemplate, TrendingUp, Trophy } from "lucide-react";
import PanelShell, { type ItemNav } from "@/app/components/panel/PanelShell";

const ITEMS: ItemNav[] = [
  { href: "/dashboard/user", label: "Mi entrenamiento", corto: "Inicio", icono: Home, exacto: true },
  { href: "/dashboard/user/logros", label: "Mis logros", corto: "Logros", icono: Trophy },
  { href: "/dashboard/user/progreso", label: "Mi progreso", corto: "Progreso", icono: TrendingUp },
  { href: "/dashboard/user/plantillas", label: "Rutinas del gym", corto: "Rutinas", icono: LayoutTemplate },
  { href: "/dashboard/user/rutina", label: "Armar mi rutina", icono: ClipboardList },
  { href: "/dashboard/user/pagar", label: "Pagar mi cuota", corto: "Cuota", icono: CreditCard },
];

export default function UserLayout({ children }: { children: React.ReactNode }) {
  return (
    <PanelShell seccion="Mi cuenta" items={ITEMS} barraInferior={ITEMS.filter((i) => i.corto)}>
      {children}
    </PanelShell>
  );
}
