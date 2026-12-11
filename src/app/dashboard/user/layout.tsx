"use client";

import { ClipboardList, CreditCard, Home, LayoutTemplate, TrendingUp, Trophy } from "lucide-react";
import PanelShell from "@/app/components/panel/PanelShell";

export default function UserLayout({ children }: { children: React.ReactNode }) {
  return (
    <PanelShell seccion="Mi cuenta" items={[
        { href: "/dashboard/user", label: "Mi entrenamiento", icono: Home, exacto: true },
        { href: "/dashboard/user/logros", label: "Mis logros", icono: Trophy },
        { href: "/dashboard/user/progreso", label: "Mi progreso", icono: TrendingUp },
        { href: "/dashboard/user/plantillas", label: "Rutinas del gym", icono: LayoutTemplate },
        { href: "/dashboard/user/rutina", label: "Armar mi rutina", icono: ClipboardList },
        { href: "/dashboard/user/pagar", label: "Pagar mi cuota", icono: CreditCard },
      ]}>
      {children}
    </PanelShell>
  );
}
