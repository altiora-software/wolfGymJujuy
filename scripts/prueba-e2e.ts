// Prueba de punta a punta contra la app corriendo (local o desplegada).
//
// Uso:
//   npm run prueba -- 30111222                 → usa ese DNI para el cliente de prueba
//   npm run prueba -- 30111222 --dejar         → deja los datos cargados para probar a mano
//   npm run prueba -- 30111222 --entrenador 30999888 --url http://localhost:3000
//
// También se puede definir PRUEBA_DNI, PRUEBA_DNI_ENTRENADOR y PRUEBA_URL en el .env.
// Necesita DATABASE_URL (crea un admin temporal) y la app levantada (npm run dev).
// Todo lo que crea se llama "[PRUEBA] ..." y se borra al final, salvo con --dejar.
import "dotenv/config";
import { randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

// ---------- argumentos ----------
const args = process.argv.slice(2);
const valor = (flag: string) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : undefined;
};
const posicionales = args.filter((a, i) => !a.startsWith("--") && !args[i - 1]?.startsWith("--"));

const DNI = (posicionales[0] ?? process.env.PRUEBA_DNI ?? "").replace(/\D/g, "");
const DNI_ENTRENADOR = (valor("--entrenador") ?? process.env.PRUEBA_DNI_ENTRENADOR ?? "99999998").replace(/\D/g, "");
const URL_BASE = (valor("--url") ?? process.env.PRUEBA_URL ?? "http://localhost:3000").replace(/\/$/, "");
const DEJAR = args.includes("--dejar");

const PREFIJO = "[PRUEBA]";
const EMAIL_ADMIN = "prueba-e2e@wolfgym.local";
const CLAVE_ADMIN = randomBytes(6).toString("hex");

if (!/^\d{7,9}$/.test(DNI) || !/^\d{7,9}$/.test(DNI_ENTRENADOR) || DNI === DNI_ENTRENADOR) {
  console.error("Pasá un DNI de 7 a 9 números (y distinto al del entrenador). Ej: npm run prueba -- 30111222");
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error("Falta DATABASE_URL (en el .env).");
  process.exit(1);
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

// ---------- utilidades ----------
const verde = (t: string) => `\x1b[32m${t}\x1b[0m`;
const rojo = (t: string) => `\x1b[31m${t}\x1b[0m`;
const gris = (t: string) => `\x1b[90m${t}\x1b[0m`;

let pasos = 0;
let fallas = 0;

function ok(descripcion: string, condicion: unknown, detalle?: unknown) {
  pasos++;
  if (condicion) {
    console.log(`  ${verde("✓")} ${descripcion}`);
  } else {
    fallas++;
    console.log(`  ${rojo("✗")} ${descripcion}`);
    if (detalle !== undefined) console.log(gris(`      ${JSON.stringify(detalle).slice(0, 400)}`));
  }
}

function titulo(t: string) {
  console.log(`\n${t}`);
}

type Respuesta = { status: number; json: any }; // eslint-disable-line @typescript-eslint/no-explicit-any

/** Cliente HTTP con su propia cookie de sesión (admin, entrenador, cliente o kiosco). */
function cliente() {
  let cookie = "";
  return async (metodo: string, ruta: string, cuerpo?: unknown): Promise<Respuesta> => {
    const res = await fetch(URL_BASE + ruta, {
      method: metodo,
      headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
      redirect: "manual",
    });
    const nueva = res.headers.getSetCookie().find((c) => c.startsWith("token="));
    if (nueva) cookie = nueva.split(";")[0];
    const texto = await res.text();
    let json: unknown = null;
    try {
      json = JSON.parse(texto);
    } catch {
      json = texto.slice(0, 200);
    }
    return { status: res.status, json };
  };
}

const hoyInput = () => new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 10); // fecha en Argentina
const diaSemanaHoy = () => new Date(Date.now() - 3 * 3600 * 1000).getUTCDay();

async function borrarDatosDePrueba() {
  await prisma.user.deleteMany({
    where: { OR: [{ dni: { in: [DNI, DNI_ENTRENADOR] }, name: { startsWith: PREFIJO } }, { email: EMAIL_ADMIN }] },
  });
}

// ---------- prueba ----------
async function main() {
  console.log(`Prueba de punta a punta contra ${URL_BASE}`);
  console.log(gris(`Cliente DNI ${DNI} · Entrenador DNI ${DNI_ENTRENADOR}${DEJAR ? " · se dejan los datos" : ""}`));

  // 0. Que los DNI no sean de gente real
  const ocupados = await prisma.user.findMany({
    where: { dni: { in: [DNI, DNI_ENTRENADOR] }, NOT: { name: { startsWith: PREFIJO } } },
    select: { name: true, dni: true },
  });
  if (ocupados.length) {
    console.error(rojo(`\nEse DNI ya es de una persona real: ${ocupados.map((u) => `${u.name} (${u.dni})`).join(", ")}. Usá otro.`));
    process.exit(1);
  }
  await borrarDatosDePrueba();

  const admin = cliente();
  const entrenador = cliente();
  const alumno = cliente();
  const kiosco = cliente();
  let configOriginal: Record<string, unknown> | null = null;

  try {
    titulo("1. Servidor y administrador");
    const ping = await kiosco("GET", "/api/ingreso").catch(() => null);
    if (!ping) {
      console.error(rojo(`  No responde ${URL_BASE}. ¿Está corriendo "npm run dev"?`));
      process.exit(1);
    }
    ok("La app responde", ping.status === 200, ping);

    await prisma.user.create({
      data: { name: `${PREFIJO} Admin`, email: EMAIL_ADMIN, password: await bcrypt.hash(CLAVE_ADMIN, 10), role: "ADMIN", activo: true },
    });
    const login = await admin("POST", "/api/auth/login", { email: EMAIL_ADMIN, password: CLAVE_ADMIN });
    ok("El admin entra con email y contraseña", login.status === 200 && login.json.redirect === "/dashboard/admin", login.json);

    const cfg = await admin("GET", "/api/admin/configuracion");
    ok("Lee la configuración de la pantalla de ingreso", cfg.status === 200, cfg.json);
    configOriginal = cfg.json.configuracion;
    const ponerModo = (modoIngreso: string) =>
      admin("PUT", "/api/admin/configuracion", { ...configOriginal, modoIngreso, mostrarCuota: true, mostrarRutina: true });

    titulo("2. Alta de entrenador y cliente");
    const t = await admin("POST", "/api/admin/usuarios", { name: `${PREFIJO} Entrenador`, dni: DNI_ENTRENADOR, role: "TRAINER" });
    ok("Crea el entrenador", t.status === 201, t.json);
    const c = await admin("POST", "/api/admin/usuarios", {
      name: `${PREFIJO} Cliente`,
      dni: DNI,
      role: "USER",
      entrenadorId: t.json.usuario?.id,
    });
    ok("Crea el cliente con su entrenador", c.status === 201, c.json);
    const clienteId: string = c.json.usuario?.id;
    const dup = await admin("POST", "/api/admin/usuarios", { name: `${PREFIJO} Repetido`, dni: DNI, role: "USER" });
    ok("No deja repetir el DNI", dup.status === 409, dup.json);

    titulo("3. Cuota");
    await ponerModo("ENTRADA");
    const sinPago = await kiosco("POST", "/api/ingreso", { dni: DNI });
    ok("Sin cuota pagada, el kiosco no lo deja entrar", sinPago.status === 403 && sinPago.json.motivo === "cuota", sinPago.json);
    const pago = await admin("POST", `/api/admin/usuarios/${clienteId}/pagos`, { monto: 1000, metodo: "Efectivo", inicioMembresia: hoyInput() });
    ok("Registra el pago de un mes", pago.status === 201, pago.json);

    titulo("4. Rutina (como entrenador)");
    const tl = await entrenador("POST", "/api/auth/dni", { dni: DNI_ENTRENADOR });
    ok("El entrenador entra con su DNI", tl.status === 200 && tl.json.redirect === "/dashboard/trainer", tl.json);
    const mis = await entrenador("GET", "/api/trainer/clientes");
    ok("Ve al cliente en su lista", JSON.stringify(mis.json).includes(clienteId), mis.json);
    const rutina = await entrenador("PUT", `/api/trainer/rutinas/${clienteId}`, {
      nombre: `${PREFIJO} Rutina`,
      objetivo: "Fuerza",
      dias: [
        {
          diaSemana: diaSemanaHoy(),
          titulo: "Piernas",
          ejercicios: [
            { nombre: "Sentadilla", series: 4, repeticiones: "10", peso: "60 kg", descanso: "90 s" },
            { nombre: "Prensa", series: 3, repeticiones: "12" },
          ],
        },
      ],
    });
    ok("Guarda una rutina con el día de hoy", rutina.status === 200, rutina.json);
    const prohibido = await entrenador("GET", "/api/admin/resumen");
    ok("El entrenador no puede ver el panel de admin", prohibido.status === 403, prohibido.json);

    titulo("5. Kiosco, modo solo entrada");
    const e1 = await kiosco("POST", "/api/ingreso", { dni: DNI });
    ok("Marca la entrada", e1.status === 200 && e1.json.tipo === "entrada" && !e1.json.yaIngresoHoy, e1.json);
    ok("Muestra la cuota al día", e1.json.cuota?.estado === "al_dia", e1.json.cuota);
    ok("Muestra la rutina de hoy", e1.json.rutina?.delDia?.ejercicios?.length === 2, e1.json.rutina);
    ok("No abre sesión en el kiosco", !(await kiosco("GET", "/api/user/me")).json?.user);
    const e2 = await kiosco("POST", "/api/ingreso", { dni: DNI });
    ok("La segunda vez avisa que ya estaba registrado", e2.json.yaIngresoHoy === true, e2.json);
    const et = await kiosco("POST", "/api/ingreso", { dni: DNI_ENTRENADOR });
    ok("El entrenador también marca su entrada", et.status === 200 && et.json.cuota === null, et.json);
    const nada = await kiosco("POST", "/api/ingreso", { dni: "11111111" });
    ok("Un DNI que no existe da error claro", nada.status === 404, nada.json);

    titulo("6. Kiosco, modo entrada y salida");
    const m = await ponerModo("ENTRADA_SALIDA");
    ok("El admin cambia el modo", m.status === 200, m.json);
    const s1 = await kiosco("POST", "/api/ingreso", { dni: DNI });
    ok("Como ya estaba adentro, marca la salida", s1.json.tipo === "salida" && s1.json.minutos >= 1, s1.json);
    const s2 = await kiosco("POST", "/api/ingreso", { dni: DNI });
    ok("Vuelve a entrar", s2.json.tipo === "entrada", s2.json);
    const s3 = await kiosco("POST", "/api/ingreso", { dni: DNI });
    ok("Y vuelve a salir", s3.json.tipo === "salida", s3.json);

    titulo("7. Panel del cliente");
    const cl = await alumno("POST", "/api/auth/dni", { dni: DNI });
    ok("El cliente entra a su panel con el DNI", cl.status === 200 && cl.json.redirect === "/dashboard/user", cl.json);
    const me = await alumno("GET", "/api/user/me");
    ok("Ve su cuota, su pago y su rutina", me.json.cuota?.estado === "al_dia" && me.json.user?.pagos?.length === 1 && me.json.rutina, me.json);
    ok("Ve sus ingresos", me.json.user?.asistencias?.length >= 2, me.json.user?.asistencias);
    const ajeno = await alumno("GET", "/api/admin/usuarios");
    ok("No puede ver datos del admin", ajeno.status === 403, ajeno.json);

    titulo("8. Panel del admin");
    const asis = await admin("GET", `/api/admin/asistencias?fecha=${hoyInput()}`);
    const delCliente = (asis.json.asistencias ?? []).filter((a: { user: { id: string } }) => a.user.id === clienteId);
    ok("Ve las entradas y salidas del día", delCliente.length === 2 && delCliente.every((a: { salida: string | null }) => a.salida), delCliente);
    const res = await admin("GET", "/api/admin/resumen");
    ok("El resumen cuenta los ingresos de hoy", res.json.totales?.ingresosHoy >= 2, res.json.totales);

    titulo("9. Cuenta deshabilitada");
    const off = await admin("PATCH", `/api/admin/usuarios/${clienteId}`, { activo: false });
    ok("El admin deshabilita al cliente", off.status === 200 && off.json.usuario?.activo === false, off.json);
    const bloqueado = await kiosco("POST", "/api/ingreso", { dni: DNI });
    ok("El kiosco no lo deja entrar", bloqueado.status === 403 && bloqueado.json.motivo === "inactivo", bloqueado.json);
    const sinPanel = await cliente()("POST", "/api/auth/dni", { dni: DNI });
    ok("Tampoco puede entrar a su panel", sinPanel.status === 403, sinPanel.json);
    await admin("PATCH", `/api/admin/usuarios/${clienteId}`, { activo: true });
  } finally {
    if (configOriginal) {
      const { modoIngreso, mostrarCuota, mostrarRutina, tituloKiosco, mensajeKiosco } = configOriginal;
      await admin("PUT", "/api/admin/configuracion", { modoIngreso, mostrarCuota, mostrarRutina, tituloKiosco, mensajeKiosco }).catch(() => {});
    }
    if (DEJAR) {
      console.log(`\nDatos de prueba dejados para probar a mano:`);
      console.log(`  Kiosco:      ${URL_BASE}/ingreso  → DNI ${DNI} (cliente) o ${DNI_ENTRENADOR} (entrenador)`);
      console.log(`  Login DNI:   ${URL_BASE}/login    → DNI ${DNI} o ${DNI_ENTRENADOR}`);
      console.log(`  Admin:       ${EMAIL_ADMIN} / ${CLAVE_ADMIN}`);
      console.log(gris(`  Para borrarlos: npm run prueba -- ${DNI} --entrenador ${DNI_ENTRENADOR} (sin --dejar)`));
    } else {
      await borrarDatosDePrueba();
      console.log(gris("\nDatos de prueba borrados y configuración restaurada."));
    }
    await prisma.$disconnect();
  }

  console.log(fallas ? rojo(`\n${fallas} de ${pasos} pasos fallaron.`) : verde(`\nTodo OK: ${pasos} pasos.`));
  process.exit(fallas ? 1 : 0);
}

main().catch(async (e) => {
  console.error(rojo(`\nError inesperado: ${(e as Error).message}`));
  await prisma.$disconnect();
  process.exit(1);
});
