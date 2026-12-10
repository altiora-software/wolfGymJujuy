// Configuración de Prisma 7: dónde está el esquema y a qué base se conecta la CLI.
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "src/prisma/schema.prisma",
  datasource: {
    // `prisma generate` no necesita la base; `db push` sí.
    // Con Supabase, la CLI usa la conexión directa (DIRECT_URL, puerto 5432)
    // y la app usa la del pooler (DATABASE_URL, puerto 6543).
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "",
  },
});
