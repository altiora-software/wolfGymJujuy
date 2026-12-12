import type { MetadataRoute } from "next";

// Hace que la web se pueda instalar como app en el celular (y en la compu).
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/app",
    name: "Wolf Gym",
    short_name: "Wolf Gym",
    description: "Tu rutina, tu cuota, tu progreso y tus logros en Wolf Gym.",
    lang: "es-AR",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#121212",
    theme_color: "#121212",
    categories: ["health", "fitness", "sports"],
    icons: [
      { src: "/pwa/icono-96.png", sizes: "96x96", type: "image/png", purpose: "any" },
      { src: "/pwa/icono-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa/icono-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa/icono-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Mi entrenamiento", short_name: "Entrenar", url: "/dashboard/user", icons: [{ src: "/pwa/icono-96.png", sizes: "96x96" }] },
      { name: "Mis logros", short_name: "Logros", url: "/dashboard/user/logros", icons: [{ src: "/pwa/icono-96.png", sizes: "96x96" }] },
      { name: "Pagar mi cuota", short_name: "Cuota", url: "/dashboard/user/pagar", icons: [{ src: "/pwa/icono-96.png", sizes: "96x96" }] },
    ],
  };
}
