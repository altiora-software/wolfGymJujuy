"use client";

import { Home } from "lucide-react";
import PanelShell from "@/app/components/panel/PanelShell";

export default function UserLayout({ children }: { children: React.ReactNode }) {
  return (
    <PanelShell seccion="Mi cuenta" items={[{ href: "/dashboard/user", label: "Mi entrenamiento", icono: Home }]}>
      {children}
    </PanelShell>
  );
}
