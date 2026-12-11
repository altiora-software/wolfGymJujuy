"use client";
// Gestión de clientes, entrenadores y administradores desde el panel de administración.

import { useMemo, useState } from "react";
import Link from "next/link";
import { ClipboardList, CreditCard, KeyRound, Pencil, Plus, Power, Search, Trash2 } from "lucide-react";
import {
  Badge,
  BadgeCuota,
  Boton,
  Campo,
  Cargando,
  claseInput,
  cx,
  MensajeError,
  Modal,
  PageHeader,
  Tabla,
  Vacio,
} from "./ui";
import { enviar, useApi } from "./useApi";
import CambiarContrasena from "./CambiarContrasena";
import {
  estadoCuota,
  fechaAInput,
  fechaDesdeInput,
  formatoFecha,
  finSegunPlan,
  formatoPesos,
  inicioSugerido as calcularInicio,
  textoDuracion,
  type EstadoCuota,
} from "@/lib/membresia";

type Rol = "USER" | "TRAINER" | "ADMIN";

type Pago = { id: string; fechaPago: string; inicioMembresia: string; finMembresia: string; monto: number | null; metodo: string | null };

type Persona = {
  id: string;
  name: string;
  dni: string | null;
  email: string | null;
  telefono: string | null;
  role: Rol;
  activo: boolean;
  entrenadorId: string | null;
  entrenador: { id: string; name: string } | null;
  pagos: Pago[];
  asistencias: { fecha: string }[];
  _count: { clientes: number; rutinas: number };
};

const TEXTOS: Record<Rol, { titulo: string; descripcion: string; singular: string; nuevo: string }> = {
  USER: {
    titulo: "Clientes",
    descripcion: "Altas, cuotas, entrenador asignado y habilitación para ingresar.",
    singular: "cliente",
    nuevo: "Nuevo cliente",
  },
  TRAINER: {
    titulo: "Entrenadores",
    descripcion: "Los entrenadores ingresan con su DNI y arman las rutinas de los clientes.",
    singular: "entrenador",
    nuevo: "Nuevo entrenador",
  },
  ADMIN: {
    titulo: "Administradores",
    descripcion: "Personas que entran con email y contraseña y ven todo el panel.",
    singular: "administrador",
    nuevo: "Nuevo administrador",
  },
};

const FILTROS: { id: "todos" | EstadoCuota | "inactivos"; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "al_dia", label: "Al día" },
  { id: "por_vencer", label: "Por vencer" },
  { id: "vencida", label: "Vencidas" },
  { id: "sin_pagos", label: "Sin pagos" },
  { id: "inactivos", label: "Deshabilitados" },
];

export default function GestionPersonas({ rol }: { rol: Rol }) {
  const t = TEXTOS[rol];
  const { data, cargando, error, recargar } = useApi<{ usuarios: Persona[] }>(`/api/admin/usuarios?rol=${rol}`);
  const entrenadores = useApi<{ usuarios: Persona[] }>(rol === "USER" ? "/api/admin/usuarios?rol=TRAINER" : null);

  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<(typeof FILTROS)[number]["id"]>("todos");
  const [editando, setEditando] = useState<Persona | "nuevo" | null>(null);
  const [pagando, setPagando] = useState<Persona | null>(null);
  const [historial, setHistorial] = useState<Persona | null>(null);
  const [borrando, setBorrando] = useState<Persona | null>(null);
  const [clave, setClave] = useState<Persona | null>(null);
  const [cambiando, setCambiando] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const filas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return (data?.usuarios ?? [])
      .map((p) => ({ ...p, cuota: estadoCuota(p.pagos) }))
      .filter((p) => !q || p.name.toLowerCase().includes(q) || (p.dni ?? "").includes(q) || (p.email ?? "").toLowerCase().includes(q))
      .filter((p) => {
        if (rol !== "USER" || filtro === "todos") return true;
        if (filtro === "inactivos") return !p.activo;
        return p.activo && p.cuota.estado === filtro;
      });
  }, [data, busqueda, filtro, rol]);

  const conteo = useMemo(() => {
    const c: Record<string, number> = {};
    for (const p of data?.usuarios ?? []) {
      const e = p.activo ? estadoCuota(p.pagos).estado : "inactivos";
      c[e] = (c[e] ?? 0) + 1;
    }
    c.todos = data?.usuarios.length ?? 0;
    return c;
  }, [data]);

  const alternarActivo = async (p: Persona) => {
    setCambiando(p.id);
    try {
      await enviar(`/api/admin/usuarios/${p.id}`, "PATCH", { activo: !p.activo });
      await recargar();
    } catch (e) {
      setAviso((e as Error).message);
    } finally {
      setCambiando(null);
    }
  };

  return (
    <>
      <PageHeader
        titulo={t.titulo}
        descripcion={t.descripcion}
        acciones={
          <Boton onClick={() => setEditando("nuevo")}>
            <Plus size={16} /> {t.nuevo}
          </Boton>
        }
      />

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-xs">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
          <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar por nombre, DNI o email" className={cx(claseInput, "pl-9")} />
        </div>
        {rol === "USER" && (
          <div className="flex flex-wrap gap-2">
            {FILTROS.map((f) => (
              <button
                key={f.id}
                onClick={() => setFiltro(f.id)}
                className={cx(
                  "rounded-full px-3 py-1.5 text-xs font-medium ring-1 transition",
                  filtro === f.id ? "bg-red-600 text-white ring-red-600" : "text-neutral-400 ring-white/10 hover:text-white"
                )}
              >
                {f.label} <span className="ml-1 opacity-60">{conteo[f.id] ?? 0}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mb-4 space-y-2">
        <MensajeError>{error}</MensajeError>
        <MensajeError>{aviso}</MensajeError>
      </div>

      {cargando && !data ? (
        <Cargando />
      ) : filas.length === 0 ? (
        <Vacio
          titulo={busqueda || filtro !== "todos" ? "No hay resultados" : `Todavía no hay ${t.titulo.toLowerCase()}`}
          descripcion={busqueda || filtro !== "todos" ? "Probá con otra búsqueda o filtro." : `Cargá el primer ${t.singular} para empezar.`}
        />
      ) : (
        <Tabla
          columnas={
            rol === "USER"
              ? ["Cliente", "Contacto", "Entrenador", "Cuota", "Último ingreso", "Estado", ""]
              : rol === "TRAINER"
              ? ["Entrenador", "Contacto", "Alumnos", "Último ingreso", "Estado", ""]
              : ["Administrador", "Email", "Estado", ""]
          }
        >
          {filas.map((p) => (
            <tr key={p.id} className="transition hover:bg-white/[0.02]">
              <td className="px-4 py-3">
                <p className="font-medium text-white">{p.name}</p>
                <p className="text-xs tabular-nums text-neutral-500">{p.dni ? `DNI ${p.dni}` : "Sin DNI"}</p>
              </td>
              {rol === "ADMIN" ? (
                <td className="px-4 py-3 text-neutral-300">{p.email}</td>
              ) : (
                <td className="px-4 py-3 text-neutral-300">
                  <p>{p.telefono || "—"}</p>
                  {p.email && <p className="text-xs text-neutral-500">{p.email}</p>}
                </td>
              )}
              {rol === "USER" && <td className="px-4 py-3 text-neutral-300">{p.entrenador?.name ?? <span className="text-neutral-600">Sin asignar</span>}</td>}
              {rol === "USER" && (
                <td className="px-4 py-3">
                  <BadgeCuota estado={p.cuota.estado} diasRestantes={p.cuota.diasRestantes} />
                  {p.cuota.vence && <p className="mt-1 text-xs text-neutral-500">Vence {formatoFecha(p.cuota.vence)}</p>}
                </td>
              )}
              {rol === "TRAINER" && <td className="px-4 py-3 tabular-nums text-neutral-300">{p._count.clientes}</td>}
              {rol !== "ADMIN" && (
                <td className="px-4 py-3 text-neutral-400">{p.asistencias[0] ? formatoFecha(p.asistencias[0].fecha) : "—"}</td>
              )}
              <td className="px-4 py-3">{p.activo ? <Badge tono="verde">Habilitado</Badge> : <Badge tono="rojo">Deshabilitado</Badge>}</td>
              <td className="px-4 py-3">
                <div className="flex justify-end gap-1">
                  {rol === "USER" && (
                    <>
                      <Boton tamano="sm" onClick={() => setPagando(p)} title="Registrar pago">
                        <CreditCard size={14} /> Cobrar
                      </Boton>
                      <Boton tamano="sm" variante="secundario" onClick={() => setHistorial(p)} title="Ver pagos">
                        Pagos
                      </Boton>
                      <Link
                        href={`/dashboard/admin/rutinas/${p.id}`}
                        title="Rutina"
                        className="inline-flex items-center rounded-xl px-2 text-neutral-400 hover:bg-white/5 hover:text-white"
                      >
                        <ClipboardList size={16} />
                      </Link>
                    </>
                  )}
                  <Boton
                    tamano="sm"
                    variante="fantasma"
                    title={p.activo ? "Deshabilitar" : "Habilitar"}
                    cargando={cambiando === p.id}
                    onClick={() => alternarActivo(p)}
                  >
                    <Power size={14} className={p.activo ? "text-emerald-400" : "text-red-400"} />
                  </Boton>
                  <Boton tamano="sm" variante="fantasma" title="Cambiar contraseña" onClick={() => setClave(p)}>
                    <KeyRound size={14} />
                  </Boton>
                  <Boton tamano="sm" variante="fantasma" title="Editar" onClick={() => setEditando(p)}>
                    <Pencil size={14} />
                  </Boton>
                  <Boton tamano="sm" variante="fantasma" title="Eliminar" onClick={() => setBorrando(p)}>
                    <Trash2 size={14} />
                  </Boton>
                </div>
              </td>
            </tr>
          ))}
        </Tabla>
      )}

      {editando && (
        <FormPersona
          rol={rol}
          persona={editando === "nuevo" ? null : editando}
          entrenadores={entrenadores.data?.usuarios ?? []}
          onCerrar={() => setEditando(null)}
          onGuardado={async (nuevoId) => {
            setEditando(null);
            await recargar();
            // Al dar de alta un cliente, seguimos directo con el cobro de la primera cuota
            if (rol === "USER" && nuevoId) {
              const res = await fetch(`/api/admin/usuarios?rol=USER`).then((r) => r.json());
              const creado = (res.usuarios as Persona[]).find((u) => u.id === nuevoId);
              if (creado) setPagando(creado);
            }
          }}
        />
      )}
      {pagando && <FormPago persona={pagando} onCerrar={() => setPagando(null)} onGuardado={() => { setPagando(null); recargar(); }} />}
      {historial && (
        <HistorialPagos
          persona={(data?.usuarios ?? []).find((u) => u.id === historial.id) ?? historial}
          onCerrar={() => setHistorial(null)}
          onCambio={recargar}
        />
      )}
      {clave && <CambiarContrasena modo="admin" persona={clave} onCerrar={() => setClave(null)} />}
      {borrando && (
        <ConfirmarBorrado
          persona={borrando}
          singular={t.singular}
          onCerrar={() => setBorrando(null)}
          onBorrado={() => {
            setBorrando(null);
            recargar();
          }}
        />
      )}
    </>
  );
}

function FormPersona({
  rol,
  persona,
  entrenadores,
  onCerrar,
  onGuardado,
}: {
  rol: Rol;
  persona: Persona | null;
  entrenadores: Persona[];
  onCerrar: () => void;
  onGuardado: (nuevoId?: string) => void;
}) {
  const [form, setForm] = useState({
    name: persona?.name ?? "",
    dni: persona?.dni ?? "",
    telefono: persona?.telefono ?? "",
    email: persona?.email ?? "",
    password: "",
    entrenadorId: persona?.entrenadorId ?? "",
    activo: persona?.activo ?? true,
  });
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value }));

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    try {
      const body = { ...form, role: rol, entrenadorId: rol === "USER" ? form.entrenadorId : undefined };
      if (persona) {
        await enviar(`/api/admin/usuarios/${persona.id}`, "PATCH", body);
        onGuardado();
      } else {
        const res = await enviar<{ usuario: { id: string } }>("/api/admin/usuarios", "POST", body);
        onGuardado(res.usuario.id);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  const titulo = persona ? `Editar ${TEXTOS[rol].singular}` : TEXTOS[rol].nuevo;

  return (
    <Modal abierto onCerrar={onCerrar} titulo={titulo} descripcion={rol !== "ADMIN" ? "Con el DNI va a poder marcar su ingreso en la pantalla de la entrada." : undefined}>
      <form onSubmit={guardar} className="space-y-4">
        <Campo etiqueta="Nombre y apellido">
          <input required value={form.name} onChange={set("name")} className={claseInput} placeholder="Ej: Juan Pérez" />
        </Campo>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="DNI">
            <input required inputMode="numeric" value={form.dni} onChange={set("dni")} className={claseInput} placeholder="Sin puntos" />
          </Campo>
          <Campo etiqueta="Teléfono">
            <input value={form.telefono} onChange={set("telefono")} className={claseInput} placeholder="388 ..." />
          </Campo>
        </div>
        <Campo etiqueta={rol === "ADMIN" ? "Email" : "Email (opcional)"}>
          <input type="email" required={rol === "ADMIN"} value={form.email} onChange={set("email")} className={claseInput} />
        </Campo>
        {rol === "ADMIN" && (
          <Campo etiqueta={persona ? "Nueva contraseña" : "Contraseña"} ayuda={persona ? "Dejala vacía para no cambiarla." : "Mínimo 6 caracteres."}>
            <input type="password" required={!persona} value={form.password} onChange={set("password")} className={claseInput} />
          </Campo>
        )}
        {rol === "USER" && (
          <Campo etiqueta="Entrenador asignado">
            <select value={form.entrenadorId} onChange={set("entrenadorId")} className={claseInput}>
              <option value="">Sin asignar</option>
              {entrenadores.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
          </Campo>
        )}
        <label className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2.5 text-sm">
          <input type="checkbox" checked={form.activo} onChange={set("activo")} className="h-4 w-4 accent-red-600" />
          Habilitado para ingresar
        </label>
        <MensajeError>{error}</MensajeError>
        <div className="flex justify-end gap-2 pt-2">
          <Boton type="button" variante="secundario" onClick={onCerrar}>
            Cancelar
          </Boton>
          <Boton type="submit" cargando={guardando}>
            {persona ? "Guardar cambios" : rol === "USER" ? "Crear y cobrar cuota" : "Crear"}
          </Boton>
        </div>
      </form>
    </Modal>
  );
}

const METODOS = ["Efectivo", "Transferencia", "Mercado Pago", "Débito", "Crédito"];

type PlanCobro = { id: string; nombre: string; precio: number; duracion: number; unidad: string };

function FormPago({ persona, onCerrar, onGuardado }: { persona: Persona; onCerrar: () => void; onGuardado: () => void }) {
  // Si la cuota sigue vigente, el nuevo período arranca cuando termina el actual
  const inicioSugerido = calcularInicio(persona.pagos);
  const { data: planes } = useApi<{ planes: PlanCobro[] }>("/api/planes");
  const [planId, setPlanId] = useState("");
  const [inicio, setInicio] = useState(fechaAInput(inicioSugerido));
  const [fin, setFin] = useState(fechaAInput(finSegunPlan(inicioSugerido, null)));
  const [monto, setMonto] = useState("");
  const [metodo, setMetodo] = useState(METODOS[0]);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const plan = planes?.planes.find((p) => p.id === planId) ?? null;

  const cambiarInicio = (v: string) => {
    setInicio(v);
    if (v) setFin(fechaAInput(finSegunPlan(fechaDesdeInput(v), plan)));
  };

  const elegirPlan = (id: string) => {
    setPlanId(id);
    const p = planes?.planes.find((x) => x.id === id) ?? null;
    if (p) setMonto(String(p.precio));
    if (inicio) setFin(fechaAInput(finSegunPlan(fechaDesdeInput(inicio), p)));
  };

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    try {
      await enviar(`/api/admin/usuarios/${persona.id}/pagos`, "POST", {
        inicioMembresia: inicio,
        finMembresia: fin,
        monto: monto === "" ? undefined : Number(monto),
        metodo,
        planId: planId || undefined,
      });
      onGuardado();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal abierto onCerrar={onCerrar} titulo={`Cobrar cuota a ${persona.name}`} descripcion="Al registrar el pago el cliente queda habilitado para ingresar.">
      <form onSubmit={guardar} className="space-y-4">
        <Campo etiqueta="Plan" ayuda={plan ? `${formatoPesos(plan.precio)} por ${textoDuracion(plan)}. Podés ajustar el monto y las fechas.` : "Elegí un plan para completar el monto y las fechas solos."}>
          <select value={planId} onChange={(e) => elegirPlan(e.target.value)} className={claseInput}>
            <option value="">Sin plan (monto libre, un mes)</option>
            {planes?.planes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre} · {formatoPesos(p.precio)}
              </option>
            ))}
          </select>
        </Campo>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Desde">
            <input type="date" required value={inicio} onChange={(e) => cambiarInicio(e.target.value)} className={claseInput} />
          </Campo>
          <Campo etiqueta="Hasta" ayuda={plan ? `Según el plan: ${textoDuracion(plan)}.` : "Por defecto, un mes."}>
            <input type="date" required value={fin} onChange={(e) => setFin(e.target.value)} className={claseInput} />
          </Campo>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Monto">
            <input type="number" min={0} step="any" value={monto} onChange={(e) => setMonto(e.target.value)} className={claseInput} placeholder="$" />
          </Campo>
          <Campo etiqueta="Medio de pago">
            <select value={metodo} onChange={(e) => setMetodo(e.target.value)} className={claseInput}>
              {METODOS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </Campo>
        </div>
        <MensajeError>{error}</MensajeError>
        <div className="flex justify-end gap-2 pt-2">
          <Boton type="button" variante="secundario" onClick={onCerrar}>
            Cancelar
          </Boton>
          <Boton type="submit" cargando={guardando}>
            Registrar pago
          </Boton>
        </div>
      </form>
    </Modal>
  );
}

function HistorialPagos({ persona, onCerrar, onCambio }: { persona: Persona; onCerrar: () => void; onCambio: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const borrar = async (id: string) => {
    if (!window.confirm("¿Eliminar este pago? Esta acción no se puede deshacer.")) return;
    try {
      await enviar(`/api/admin/pagos/${id}`, "DELETE");
      onCambio();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <Modal abierto onCerrar={onCerrar} titulo={`Pagos de ${persona.name}`} ancho="max-w-2xl">
      <MensajeError>{error}</MensajeError>
      {persona.pagos.length === 0 ? (
        <Vacio titulo="Sin pagos registrados" />
      ) : (
        <ul className="divide-y divide-white/5">
          {persona.pagos.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 py-3 text-sm">
              <div>
                <p className="text-white">
                  {formatoFecha(p.inicioMembresia)} al {formatoFecha(p.finMembresia)}
                </p>
                <p className="text-xs text-neutral-500">
                  Pagado el {formatoFecha(p.fechaPago)}
                  {p.metodo ? ` · ${p.metodo}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold tabular-nums">{formatoPesos(p.monto)}</span>
                <Boton tamano="sm" variante="fantasma" title="Eliminar pago" onClick={() => borrar(p.id)}>
                  <Trash2 size={14} />
                </Boton>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

function ConfirmarBorrado({ persona, singular, onCerrar, onBorrado }: { persona: Persona; singular: string; onCerrar: () => void; onBorrado: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [borrando, setBorrando] = useState(false);
  const borrar = async () => {
    setBorrando(true);
    try {
      await enviar(`/api/admin/usuarios/${persona.id}`, "DELETE");
      onBorrado();
    } catch (e) {
      setError((e as Error).message);
      setBorrando(false);
    }
  };
  return (
    <Modal abierto onCerrar={onCerrar} titulo={`¿Eliminar a ${persona.name}?`} descripcion={`Se borran el ${singular}, sus pagos, ingresos y rutinas. Si solo querés que no pueda entrar, deshabilitalo.`}>
      <MensajeError>{error}</MensajeError>
      <div className="flex justify-end gap-2 pt-2">
        <Boton variante="secundario" onClick={onCerrar}>
          Cancelar
        </Boton>
        <Boton variante="peligro" cargando={borrando} onClick={borrar}>
          <Trash2 size={14} /> Eliminar definitivamente
        </Boton>
      </div>
    </Modal>
  );
}
