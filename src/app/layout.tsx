import type { Metadata, Viewport } from "next";
import "./globals.css";
import { monntserrat } from "./ui/fonts"; // Asegurate de que este font esté bien configurado
import Analitica from "./components/Analitica";
import InstalarApp from "./components/InstalarApp";

export const metadata: Metadata = {
  title: "Wolf Gym - Entrená con fuerza",
  description: "Web oficial de Wolf Gym. Un espacio de entrenamiento real, con comunidad, disciplina y resultados. Conocé nuestros planes y empezá hoy.",
  applicationName: "Wolf Gym",
  icons: {
    icon: "/logosinfondo.png",
    apple: "/pwa/apple-touch-icon.png",
  },
  // En iPhone, abre a pantalla completa cuando se agrega a inicio
  appleWebApp: { capable: true, title: "Wolf Gym", statusBarStyle: "black" },
};

export const viewport: Viewport = {
  themeColor: "#121212",
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body
        className={`${monntserrat.className} antialiased bg-[#121212] text-white`}
      >
        {children}
        <Analitica />
        <InstalarApp />
      </body>
    </html>
  );
}
