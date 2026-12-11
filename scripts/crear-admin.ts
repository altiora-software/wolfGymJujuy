// Crea (o actualiza) un administrador que entra con email y contraseña.
// Uso: npm run crear-admin -- "Nombre Apellido" email@dominio.com contraseña
// Necesita DATABASE_URL en el entorno (o en .env / .env.local).
import "./env";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

async function main() {
  const [name, email, password] = process.argv.slice(2);
  if (!name || !email || !password) {
    console.error('Uso: npm run crear-admin -- "Nombre Apellido" email@dominio.com contraseña');
    process.exit(1);
  }
  if (!process.env.DATABASE_URL) process.exit(1);

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
  const hash = await bcrypt.hash(password, 10);
  const user = await prisma.user.upsert({
    where: { email: email.toLowerCase() },
    update: { role: "ADMIN", activo: true, password: hash, name },
    create: { name, email: email.toLowerCase(), password: hash, role: "ADMIN", activo: true },
  });
  console.log(`Administrador listo: ${user.name} <${user.email}>`);
  await prisma.$disconnect();
}

main();
