// Carga las variables igual que Next.js: primero .env.local y después .env
// (si una variable está en los dos, gana .env.local).
import { config } from "dotenv";

config({ path: [".env.local", ".env"], quiet: true });

if (!process.env.DATABASE_URL) {
  console.error("Falta DATABASE_URL: ponela en .env o .env.local, en la raíz del proyecto.");
}
