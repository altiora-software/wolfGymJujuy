// Crea (o actualiza) un administrador que entra con email y contraseña.
// Uso: npm run crear-admin -- "Nombre Apellido" email@dominio.com contraseña
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const [name, email, password] = process.argv.slice(2);
if (!name || !email || !password) {
  console.error('Uso: npm run crear-admin -- "Nombre Apellido" email@dominio.com contraseña');
  process.exit(1);
}

const prisma = new PrismaClient();
const hash = await bcrypt.hash(password, 10);
const user = await prisma.user.upsert({
  where: { email: email.toLowerCase() },
  update: { role: "ADMIN", activo: true, password: hash, name },
  create: { name, email: email.toLowerCase(), password: hash, role: "ADMIN", activo: true },
});
console.log(`Administrador listo: ${user.name} <${user.email}>`);
await prisma.$disconnect();
