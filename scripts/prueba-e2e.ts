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
import "./env";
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
// Segundo cliente para probar asignar una rutina a varios
const DNI_OTRO = String(Number(DNI) + 1).padStart(DNI.length, "0");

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
    where: { OR: [{ dni: { in: [DNI, DNI_ENTRENADOR, DNI_OTRO] }, name: { startsWith: PREFIJO } }, { email: EMAIL_ADMIN }] },
  });
  await prisma.ejercicioBase.deleteMany({ where: { nombre: { startsWith: PREFIJO } } });
}

// ---------- prueba ----------
async function main() {
  console.log(`Prueba de punta a punta contra ${URL_BASE}`);
  console.log(gris(`Cliente DNI ${DNI} · Entrenador DNI ${DNI_ENTRENADOR}${DEJAR ? " · se dejan los datos" : ""}`));

  // 0. Que los DNI no sean de gente real
  const ocupados = await prisma.user.findMany({
    where: { dni: { in: [DNI, DNI_ENTRENADOR, DNI_OTRO] }, NOT: { name: { startsWith: PREFIJO } } },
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
    const cat = await entrenador("GET", "/api/ejercicios");
    ok("Ve el catálogo de ejercicios", cat.status === 200 && cat.json.ejercicios?.length > 0, cat.json);
    const comun = (cat.json.ejercicios ?? []).find((e: { nombre: string }) => e.nombre === "Sentadilla");
    ok("Los ejercicios comunes traen fotos reales", comun?.imagen && comun?.imagenFin, comun);
    if (comun?.imagen?.startsWith("/")) {
      const f = await fetch(`${URL_BASE}${comun.imagen}`);
      ok("Las fotos incluidas se sirven", f.status === 200, f.status);
    }
    const bib = await entrenador("GET", "/api/ejercicios/biblioteca");
    ok("Lee la biblioteca abierta de ejercicios", bib.status === 200 && bib.json.ejercicios?.length > 500, bib.status);
    const curl = (bib.json.ejercicios ?? []).find((e: { id: string }) => e.id === "Hammer_Curls");
    if (curl) {
      const imp = await entrenador("POST", "/api/ejercicios/biblioteca", { id: curl.id, nombre: `${PREFIJO} Martillo importado`, grupo: "brazos" });
      ok("Importa un ejercicio de la biblioteca con sus dos fotos", imp.status === 201, imp.json);
      const otra = await entrenador("GET", "/api/ejercicios");
      const importado = (otra.json.ejercicios ?? []).find((e: { id: string }) => e.id === imp.json.id);
      ok("Queda con foto de inicio y de final", importado?.imagen && importado?.imagenFin, importado);
    }
    const EJ = `${PREFIJO} Sentadilla búlgara`;
    const nuevoEj = await entrenador("POST", "/api/ejercicios", {
      nombre: EJ,
      grupo: "piernas",
      imagen: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
      videoUrl: "https://youtu.be/dQw4w9WgXcQ",
    });
    ok("Carga un ejercicio con foto y video", nuevoEj.status === 201, nuevoEj.json);
    const repetido = await entrenador("POST", "/api/ejercicios", { nombre: EJ.toUpperCase(), grupo: "piernas" });
    ok("No deja repetir el nombre", repetido.status === 409, repetido.json);
    const rutina = await entrenador("PUT", `/api/trainer/rutinas/${clienteId}`, {
      nombre: `${PREFIJO} Rutina`,
      objetivo: "Fuerza",
      dias: [
        {
          diaSemana: diaSemanaHoy(),
          titulo: "Piernas",
          ejercicios: [
            { nombre: "Sentadilla", series: 4, repeticiones: "10", peso: "60 kg", descanso: "90 s" },
            { nombre: EJ.toLowerCase(), series: 3, repeticiones: "12" },
          ],
        },
      ],
    });
    ok("Guarda una rutina con el día de hoy", rutina.status === 200, rutina.json);
    const ejGuardado = rutina.json.rutina?.dias?.[0]?.ejercicios?.[1];
    ok(
      "El ejercicio queda enlazado al catálogo con su imagen y video",
      ejGuardado?.media?.imagen?.startsWith("/api/ejercicios/") && ejGuardado?.media?.videoUrl && ejGuardado?.media?.grupo === "piernas",
      ejGuardado
    );
    const foto = await fetch(`${URL_BASE}${ejGuardado?.media?.imagen}`);
    ok("La foto subida se puede ver", foto.status === 200 && foto.headers.get("content-type") === "image/png", foto.status);
    const prohibido = await entrenador("GET", "/api/admin/resumen");
    ok("El entrenador no puede ver el panel de admin", prohibido.status === 403, prohibido.json);

    titulo("5. Kiosco, modo solo entrada");
    const e1 = await kiosco("POST", "/api/ingreso", { dni: DNI });
    ok("Marca la entrada", e1.status === 200 && e1.json.tipo === "entrada" && !e1.json.yaIngresoHoy, e1.json);
    ok("Muestra la cuota al día", e1.json.cuota?.estado === "al_dia", e1.json.cuota);
    ok("Muestra la rutina de hoy", e1.json.rutina?.delDia?.ejercicios?.length === 2, e1.json.rutina);
    ok("Con la imagen de cada ejercicio", !!e1.json.rutina?.delDia?.ejercicios?.[1]?.media?.imagen, e1.json.rutina?.delDia);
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
    const catCliente = await alumno("GET", "/api/ejercicios");
    ok("Ve el catálogo para armar su rutina", catCliente.status === 200 && catCliente.json.ejercicios?.length > 0, catCliente.json);
    const editaCat = await alumno("POST", "/api/ejercicios", { nombre: `${PREFIJO} Trampa`, grupo: "general" });
    ok("No puede tocar el catálogo", editaCat.status === 403, editaCat.json);
    const propia = await alumno("PUT", "/api/user/rutina", {
      nombre: `${PREFIJO} Mi rutina`,
      dias: [
        { diaSemana: 1, titulo: "Tren superior", ejercicios: [{ nombre: "Press de banca", series: 4, repeticiones: "10" }, { nombre: "Mi ejercicio inventado", series: 3 }] },
        { diaSemana: 4, ejercicios: [{ nombre: EJ, series: 4, repeticiones: "8" }] },
      ],
    });
    ok("Arma su propia rutina sin entrenador", propia.status === 200 && propia.json.rutina?.propia === true && propia.json.rutina?.entrenador === null, propia.json);
    ok(
      "Los ejercicios del catálogo traen su multimedia y los inventados no",
      propia.json.rutina?.dias?.[0]?.ejercicios?.[0]?.media?.grupo === "pecho" && propia.json.rutina?.dias?.[0]?.ejercicios?.[1]?.media === null,
      propia.json.rutina?.dias
    );
    const me2 = await alumno("GET", "/api/user/me");
    ok("Su panel muestra la rutina nueva", me2.json.rutina?.nombre === `${PREFIJO} Mi rutina` && me2.json.rutina?.dias?.length === 2, me2.json.rutina);
    const vistaEntrenador = await entrenador("GET", "/api/trainer/clientes");
    const fila = (vistaEntrenador.json.clientes ?? []).find((c: { id: string }) => c.id === clienteId);
    ok("El entrenador ve que es una rutina propia", fila?.rutina?.propia === true, fila);
    const malaRutina = await alumno("PUT", "/api/user/rutina", { nombre: "X", dias: [] });
    ok("Valida la rutina", malaRutina.status === 400, malaRutina.json);

    titulo("8. Panel del admin");
    const asis = await admin("GET", `/api/admin/asistencias?fecha=${hoyInput()}`);
    const delCliente = (asis.json.asistencias ?? []).filter((a: { user: { id: string } }) => a.user.id === clienteId);
    ok("Ve las entradas y salidas del día", delCliente.length === 2 && delCliente.every((a: { salida: string | null }) => a.salida), delCliente);
    const res = await admin("GET", "/api/admin/resumen");
    ok("El resumen cuenta los ingresos de hoy", res.json.totales?.ingresosHoy >= 2, res.json.totales);

    const otro = await admin("POST", "/api/admin/usuarios", { name: `${PREFIJO} Cliente 2`, dni: DNI_OTRO, role: "USER", activo: true });
    ok("Crea un segundo cliente", otro.status === 201 || otro.status === 200, otro.json);
    const otroId = otro.json.usuario?.id ?? otro.json.id;
    const rutinaAdmin = await admin("PUT", `/api/trainer/rutinas/${clienteId}`, {
      nombre: `${PREFIJO} Rutina del admin`,
      dias: [{ diaSemana: 2, ejercicios: [{ nombre: "Sentadilla", series: 5, repeticiones: "5" }] }],
      tambienA: [otroId],
    });
    ok("El admin arma una rutina y la asigna a dos clientes", rutinaAdmin.status === 200 && rutinaAdmin.json.asignadaA === 1, rutinaAdmin.json);
    const delOtro = await admin("GET", `/api/trainer/rutinas/${otroId}`);
    ok("El segundo cliente tiene la misma rutina", delOtro.json.rutina?.nombre === `${PREFIJO} Rutina del admin`, delOtro.json);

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
