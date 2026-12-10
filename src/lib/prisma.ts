// src/lib/prisma.ts
// Cliente de Prisma compatible con Cloudflare Workers.
//
// En Workers no se puede reutilizar una conexión entre requests, así que creamos el
// cliente por request (React `cache` lo comparte dentro del mismo request) y usamos
// el adaptador de `pg` con maxUses: 1. Funciona igual en desarrollo local con Node.
import { cache } from "react";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

export const getDb = cache(() => {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Falta la variable DATABASE_URL");
  const adapter = new PrismaPg({ connectionString, maxUses: 1 });
  return new PrismaClient({ adapter });
});

/**
 * Atajo para usar `prisma.modelo.metodo()` como antes: cada acceso pide el cliente
 * del request actual.
 */
const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const db = getDb();
    const valor = Reflect.get(db, prop);
    return typeof valor === "function" ? valor.bind(db) : valor;
  },
});

export default prisma;
