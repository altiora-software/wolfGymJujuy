"use client";

import { BadgeDollarSign, ChartColumn, ClipboardList, CreditCard, DoorOpen, LayoutDashboard, LayoutTemplate, LibraryBig, Settings, ShieldCheck, UserCog, Users } from "lucide-react";
import Link from "next/link";
import PanelShell, { type ItemNav } from "@/app/components/panel/PanelShell";

const items: ItemNav[] = [
  { href: "/dashboard/admin", label: "Resumen", icono: LayoutDashboard, exacto: true },
  { href: "/dashboard/admin/uso", label: "Uso de la app", icono: ChartColumn },
  { href: "/dashboard/admin/clientes", label: "Clientes", icono: Users },
  { href: "/dashboard/admin/entrenadores", label: "Entrenadores", icono: UserCog },
  { href: "/dashboard/admin/pagos", label: "Pagos y cuotas", icono: CreditCard },
  { href: "/dashboard/admin/planes", label: "Planes y precios", icono: BadgeDollarSign },
  { href: "/dashboard/admin/ingresos", label: "Ingresos", icono: DoorOpen },
  { href: "/dashboard/admin/rutinas", label: "Rutinas", icono: ClipboardList },
  { href: "/dashboard/admin/plantillas", label: "Plantillas", icono: LayoutTemplate },
  { href: "/dashboard/admin/ejercicios", label: "Ejercicios", icono: LibraryBig },
  { href: "/dashboard/admin/administradores", label: "Administradores", icono: ShieldCheck },
  { href: "/dashboard/admin/configuracion", label: "Pantalla de ingreso", icono: Settings },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <PanelShell
      seccion="Administración"
      items={items}
      extra={
        <Link
          href="/ingreso"
          target="_blank"
          className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500"
        >
          <DoorOpen size={16} /> Abrir pantalla de ingreso
        </Link>
      }
    >
      {children}
    </PanelShell>
  );
}
