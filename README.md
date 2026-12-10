# Wolf Gym Jujuy

Web pública del gimnasio + plataforma interna (administración, entrenadores y clientes).
Next.js 15 (App Router), Prisma + PostgreSQL y Tailwind. Se despliega en **Cloudflare Workers** con el adaptador [OpenNext](https://opennext.js.org/cloudflare).

> Se trabaja siempre sobre la rama `develop`.

## Puesta en marcha

```bash
npm install
cp .env.example .env        # completar las variables
npm run db:push             # crea/actualiza las tablas según src/prisma/schema.prisma
npm run crear-admin -- "Nombre Apellido" admin@wolfgym.com unaClaveSegura
npm run dev
```

### Variables de entorno

| Variable | Para qué |
| --- | --- |
| `DATABASE_URL` | Conexión a PostgreSQL |
| `JWT_SECRET` | Firma de las sesiones. **Obligatoria en producción** (si falta se usa un valor por defecto inseguro) |
| `RESEND_API_KEY` | Envío de emails (contacto y recuperar contraseña) |
| `NEXT_PUBLIC_BASE_URL` | URL pública, se usa en el link de recuperar contraseña |

## Despliegue en Cloudflare

La app corre en Cloudflare Workers (no en Pages: Cloudflare hoy despliega Next.js con OpenNext sobre Workers). La URL queda como `https://wolfgym.<tu-subdominio>.workers.dev`.

### Primera vez (panel de Cloudflare)

1. **Workers & Pages → Create → Import a repository** y elegí `altiora-software/wolfGymJujuy`.
2. Configuración del build:
   - Rama de producción: `develop`
   - Build command: `npx opennextjs-cloudflare build`
   - Deploy command: `npx opennextjs-cloudflare deploy`
3. En **Settings → Variables and Secrets** del Worker cargá como *Secret*: `DATABASE_URL`, `JWT_SECRET`, `RESEND_API_KEY` y `NEXT_PUBLIC_BASE_URL`. Cargalas también en **Build → Variables and secrets** (el build las necesita).
4. Deploy. Cada push a `develop` vuelve a desplegar solo.

La base de datos tiene que aceptar conexiones desde internet (Neon, Supabase, Railway, etc.). Si la conexión es lenta se puede sumar Cloudflare Hyperdrive más adelante.

### Desde tu compu

```bash
npx wrangler login
npx wrangler secret put DATABASE_URL     # repetir con JWT_SECRET y RESEND_API_KEY
npm run deploy
```

Para probar localmente con el runtime de Cloudflare: copiá `.dev.vars.example` a `.dev.vars` y corré `npm run preview`.

## Roles y cómo entra cada uno

| Rol | Cómo ingresa | Qué ve |
| --- | --- | --- |
| **Administrador** | `/login` con email y contraseña | `/dashboard/admin`: resumen, clientes, entrenadores, pagos, ingresos, rutinas y administradores |
| **Entrenador** | `/ingreso` con su DNI | `/dashboard/trainer`: alumnos, quién vino hoy y editor de rutinas |
| **Cliente** | `/ingreso` con su DNI | `/dashboard/user`: su cuota, su rutina semanal y sus pagos |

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
    dashboard/     paneles por rol (protegidos en src/middleware.ts)
    ingreso/       pantalla de ingreso con DNI
    components/
      panel/       componentes de los paneles (PanelShell, ui, GestionPersonas...)
      Reveal.tsx   animaciones al hacer scroll en la web pública
  lib/
    auth.ts        sesión JWT en cookie httpOnly y control de roles
    membresia.ts   estado de cuota, fechas y zona horaria
    datos.ts       validaciones y consultas compartidas
  prisma/schema.prisma
```
