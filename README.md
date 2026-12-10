# Wolf Gym Jujuy

Web pública del gimnasio + plataforma interna (administración, entrenadores y clientes).
Next.js 16 (App Router), React 19, Prisma 7 + PostgreSQL, Zod 4 y Tailwind 3. Se despliega en **Vercel**. Requiere **Node 20.9 o más nuevo** (probado con Node 24).

> Se trabaja siempre sobre la rama `develop`.

## Puesta en marcha

```bash
npm ci                      # instala exactamente lo del package-lock (y genera el cliente de Prisma)
cp .env.example .env        # completar las variables
npm run db:push             # crea/actualiza las tablas según src/prisma/schema.prisma
npm run crear-admin -- "Nombre Apellido" admin@wolfgym.com unaClaveSegura
npm run dev
```

### Variables de entorno

| Variable | Para qué |
| --- | --- |
| `DATABASE_URL` | Conexión a PostgreSQL que usa la app |
| `DIRECT_URL` | Opcional. Conexión que usa `npm run db:push`; si falta se usa `DATABASE_URL` |
| `JWT_SECRET` | Firma de las sesiones. **Obligatoria en producción** (si falta se usa un valor por defecto inseguro) |
| `RESEND_API_KEY` | Opcional. Envío de emails (contacto y recuperar contraseña). Sin ella la app funciona y esos envíos avisan que no están configurados |
| `NEXT_PUBLIC_BASE_URL` | URL pública, se usa en el link de recuperar contraseña |

## Despliegue en Vercel

1. En Vercel, importá `altiora-software/wolfGymJujuy`. Framework: Next.js (se detecta solo).
2. En **Settings → Environment Variables** cargá `DATABASE_URL`, `JWT_SECRET`, `RESEND_API_KEY` y `NEXT_PUBLIC_BASE_URL`.
3. El build corre `prisma generate && next build`. Los cambios del esquema se aplican aparte con `npm run db:push` apuntando a la base de producción.

## Base de datos en Supabase

La app usa Supabase solo como base Postgres (no usa Supabase Auth ni su cliente JS).

1. En Supabase, botón **Connect** del proyecto, copiá las dos cadenas del pooler:
   - **Transaction pooler** (puerto 6543) → `DATABASE_URL`. Es la que va en Vercel.
   - **Session pooler** (puerto 5432) → `DIRECT_URL`. Es la que usa `npm run db:push`.
2. Ponelas en `.env` y corré `npm run db:push` y `npm run crear-admin`.
3. En Vercel alcanza con cargar `DATABASE_URL` (la de 6543).

## Roles y cómo entra cada uno

`/ingreso` es el kiosco de la entrada. Arranca en una portada con un botón que abre el teclado en un modal. Desde **Panel admin → Pantalla de ingreso** se elige si marca *solo entrada* o *entrada y salida* (el mismo DNI marca la salida la segunda vez), si muestra cuota y rutina, y los textos de la portada. El kiosco con el DNI marca la asistencia, avisa el vencimiento y muestra la rutina del día, pero **no abre ninguna sesión**. Para ver su panel, cada cliente o entrenador entra desde `/login` con su DNI en su propio celular.

| Rol | Cómo ingresa | Qué ve |
| --- | --- | --- |
| **Administrador** | `/login` con email y contraseña | `/dashboard/admin`: resumen, clientes, entrenadores, pagos, ingresos, rutinas y administradores |
| **Entrenador** | `/login` con su DNI | `/dashboard/trainer`: alumnos, quién vino hoy y editor de rutinas |
| **Cliente** | `/login` con su DNI | `/dashboard/user`: su cuota, su rutina semanal y sus pagos |

### Pantalla de ingreso (`/ingreso`)

Pensada para una tablet o pantalla táctil en la entrada. Tiene teclado numérico (también funciona con teclado físico: números, Borrar, Enter, Esc).

Al marcar el DNI:

1. Valida que la persona exista y esté **habilitada**.
2. Para clientes, valida que la **cuota esté vigente**. Si está vencida o no tiene pagos, no lo deja pasar y le pide que vaya a recepción.
3. Registra la **asistencia** (una por día).
4. Muestra el **recordatorio de vencimiento** (en amarillo si vence en 7 días o menos).
5. Muestra la **rutina del día** según el día de la semana, si tiene una armada.
6. A los 25 segundos vuelve sola al teclado y cierra la sesión.

Las fechas y el "día de hoy" se calculan en hora de Jujuy (UTC-3), aunque el servidor corra en UTC.

### Cuotas

Desde **Clientes → Cobrar** se registra un pago. Si la cuota sigue vigente, el nuevo período arranca cuando termina el actual. Registrar un pago habilita al cliente.

### Rutinas

Los entrenadores (y el admin desde **Rutinas**) arman la rutina de cada cliente por día de la semana, con series, repeticiones, peso, descanso y notas. Se puede copiar un día a otro. Al guardar, la rutina anterior queda archivada. Si el cliente no tenía entrenador asignado, queda asignado a quien le armó la rutina.

## Estructura

```
src/
  app/
    api/
      auth/        login, dni, logout, sesion, registro y recuperar contraseña
      admin/       resumen, usuarios, pagos, asistencias (solo ADMIN)
      trainer/     clientes y rutinas (TRAINER y ADMIN)
      user/me      datos del panel del cliente
    dashboard/     paneles por rol (protegidos en src/proxy.ts)
    ingreso/       pantalla de ingreso con DNI
    components/
      panel/       componentes de los paneles (PanelShell, ui, GestionPersonas...)
      Reveal.tsx   animaciones al hacer scroll en la web pública
  lib/
    auth.ts        sesión JWT en cookie httpOnly y control de roles
    membresia.ts   estado de cuota, fechas y zona horaria
    datos.ts       validaciones y consultas compartidas
  prisma/schema.prisma   modelos (la conexión está en prisma.config.ts)
  generated/prisma/      cliente de Prisma generado (no se sube a git)
```

## Comandos útiles

| Comando | Para qué |
| --- | --- |
| `npm run dev` | Desarrollo local |
| `npm run build` | Build de producción (genera Prisma y compila) |
| `npm run lint` | ESLint |
| `npm run db:push` | Aplica el esquema a la base de `DATABASE_URL` |
| `npm run crear-admin -- "Nombre" email clave` | Crea o actualiza un administrador |
| `npm run prueba -- 30111222` | Prueba de punta a punta con ese DNI (ver abajo) |

## Prueba de punta a punta

Con la app levantada (`npm run dev`) y en otra terminal:

```bash
npm run prueba -- 30111222            # DNI del cliente de prueba (el que quieras)
npm run prueba -- 30111222 --dejar    # deja los datos para seguir probando a mano
npm run prueba -- 30111222 --entrenador 30999888 --url https://tu-app.vercel.app
```

Recorre todo: alta de entrenador y cliente, cuota, rutina, kiosco en los dos modos, login con DNI, paneles y cuenta deshabilitada. Usa un admin temporal y nombra todo como `[PRUEBA] ...`. Al final borra lo que creó y deja la configuración como estaba. Si el DNI ya es de una persona real, no hace nada. Ojo: escribe en la base de `DATABASE_URL`.
