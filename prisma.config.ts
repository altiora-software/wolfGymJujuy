// Configuración de Prisma 7: dónde está el esquema y a qué base se conecta la CLI.
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "src/prisma/schema.prisma",
  datasource: {
    // `prisma generate` no necesita la base; `db push` sí.
    url: process.env.DATABASE_URL ?? "",
  },
});
