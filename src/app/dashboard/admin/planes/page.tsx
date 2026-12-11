"use client";
// Planes y precios + datos para transferir. Todo lo edita el administrador:
// lo que se cambia acá se ve al instante en la web y en el panel de los clientes.

import { useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  FileCheck2,
  Landmark,
  Pencil,
  Percent,
  Plus,
  Sparkles,
  Star,
  Trash2,
  Users,
} from "lucide-react";
import { Badge, Boton, Campo, Card, Cargando, MensajeError, Modal, PageHeader, Vacio, claseInput, cx } from "@/app/components/panel/ui";
import { enviar, useApi } from "@/app/components/panel/useApi";
import DatosTransferencia, { type DatosPagoVista } from "@/app/components/panel/DatosTransferencia";
import { formatoPesos, textoDuracion } from "@/lib/membresia";

type Plan = {
  id: string;
  nombre: string;
  precio: number;
  duracion: number;
  unidad: "dias" | "meses";
  descripcion: string | null;
  beneficios: string[];
  destacado: boolean;
  activo: boolean;
  orden: number;
  cobradoMes: number;
  pagosMes: number;
  clientesVigentes: number;
};

type Datos = { planes: Plan[]; comprobantesPendientes: number };

export default function PlanesAdmin() {
  const { data, cargando, error, recargar, setData } = useApi<Datos>("/api/admin/planes");
  const [editando, setEditando] = useState<Plan | "nuevo" | null>(null);
  const [ajustando, setAjustando] = useState(false);
  const [borrando, setBorrando] = useState<Plan | null>(null);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);
  const [cargandoIniciales, setCargandoIniciales] = useState(false);

  const accion = async (fn: () => Promise<unknown>) => {
    setErrorAccion(null);
    try {
      await fn();
    } catch (e) {
      setErrorAccion((e as Error).message);
    }
    recargar();
  };

  const mover = (i: number, delta: number) => {
    if (!data) return;
    const lista = [...data.planes];
    const j = i + delta;
    if (j < 0 || j >= lista.length) return;
    [lista[i], lista[j]] = [lista[j], lista[i]];
    setData({ ...data, planes: lista });
    accion(() => enviar("/api/admin/planes/orden", "PUT", { ids: lista.map((p) => p.id) }));
  };

  const alternarVisible = (p: Plan) =>
    accion(() => enviar(`/api/admin/planes/${p.id}`, "PUT", { ...p, descripcion: p.descripcion ?? "", activo: !p.activo }));

  const cargarIniciales = async () => {
    setCargandoIniciales(true);
    await accion(() => enviar("/api/admin/planes/iniciales", "POST"));
    setCargandoIniciales(false);
  };

  return (
    <>
      <PageHeader
        titulo="Planes y precios"
        descripcion="Lo que cambies acá se ve al instante en la web y cuando los clientes pagan desde su cuenta."
        acciones={
          <>
            {!!data?.planes.length && (
              <Boton variante="secundario" onClick={() => setAjustando(true)}>
                <Percent size={16} /> Aumentar precios
              </Boton>
            )}
            <Boton onClick={() => setEditando("nuevo")}>
              <Plus size={16} /> Nuevo plan
            </Boton>
          </>
        }
      />
      <MensajeError>{error || errorAccion}</MensajeError>

      {!!data?.comprobantesPendientes && (
        <Link
          href="/dashboard/admin/pagos"
          className="mb-6 flex items-center gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200 transition hover:bg-amber-500/15"
        >
          <FileCheck2 size={20} className="shrink-0" />
          <span className="flex-1">
            Tenés <b>{data.comprobantesPendientes}</b> {data.comprobantesPendientes === 1 ? "comprobante" : "comprobantes"} de transferencia para revisar.
          </span>
          <span className="font-semibold">Revisar →</span>
        </Link>
      )}

      {cargando && !data ? (
        <Cargando />
      ) : data ? (
        <div className="space-y-8">
          {data.planes.length === 0 ? (
            <Vacio
              titulo="Todavía no hay planes cargados"
              descripcion="Podés crear uno de cero o cargar los que tenía la web (Pase Libre, Matutino, Semana...) y después ajustar los precios."
              accion={
                <div className="flex flex-wrap justify-center gap-2">
                  <Boton onClick={cargarIniciales} cargando={cargandoIniciales}>
                    <Sparkles size={16} /> Cargar los planes de la web
                  </Boton>
                  <Boton variante="secundario" onClick={() => setEditando("nuevo")}>
                    <Plus size={16} /> Crear de cero
                  </Boton>
                </div>
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {data.planes.map((p, i) => (
                <TarjetaPlan
                  key={p.id}
                  plan={p}
                  primero={i === 0}
                  ultimo={i === data.planes.length - 1}
                  onSubir={() => mover(i, -1)}
                  onBajar={() => mover(i, 1)}
                  onEditar={() => setEditando(p)}
                  onVisible={() => alternarVisible(p)}
                  onBorrar={() => setBorrando(p)}
                />
              ))}
            </div>
          )}

          <FormDatosPago />
        </div>
      ) : null}

      {editando && (
        <EditorPlan
          plan={editando === "nuevo" ? null : editando}
          onCerrar={() => setEditando(null)}
          onGuardado={() => {
            setEditando(null);
            recargar();
          }}
        />
      )}
      {ajustando && data && (
        <AjustePrecios
          planes={data.planes}
          onCerrar={() => setAjustando(false)}
          onGuardado={() => {
            setAjustando(false);
            recargar();
          }}
        />
      )}
      {borrando && (
        <Modal
          abierto
          onCerrar={() => setBorrando(null)}
          titulo={`¿Borrar el plan ${borrando.nombre}?`}
          descripcion="Los pagos que ya se hicieron con este plan se conservan, pero quedan sin plan. Si solo querés que no se vea en la web, mejor ocultalo."
        >
          <div className="flex justify-end gap-2">
            <Boton variante="secundario" onClick={() => setBorrando(null)}>
              Cancelar
            </Boton>
            {borrando.activo && (
              <Boton
                variante="secundario"
                onClick={() => {
                  alternarVisible(borrando);
                  setBorrando(null);
                }}
              >
                <EyeOff size={16} /> Ocultar
              </Boton>
            )}
            <Boton
              variante="peligro"
              onClick={() => {
                const id = borrando.id;
                setBorrando(null);
                accion(() => enviar(`/api/admin/planes/${id}`, "DELETE"));
              }}
            >
              <Trash2 size={16} /> Borrar
            </Boton>
          </div>
        </Modal>
      )}
    </>
  );
}

function TarjetaPlan({
  plan,
  primero,
  ultimo,
  onSubir,
  onBajar,
  onEditar,
  onVisible,
  onBorrar,
}: {
  plan: Plan;
  primero: boolean;
  ultimo: boolean;
  onSubir: () => void;
  onBajar: () => void;
  onEditar: () => void;
  onVisible: () => void;
  onBorrar: () => void;
}) {
  return (
    <section
      className={cx(
        "flex flex-col rounded-2xl border bg-neutral-900/80 p-5 transition",
        plan.destacado ? "border-red-500/40 shadow-lg shadow-red-900/20" : "border-white/5",
        !plan.activo && "opacity-60"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-bold text-white">{plan.nombre}</h3>
            {plan.destacado && (
              <Badge tono="rojo">
                <Star size={12} /> Destacado
              </Badge>
            )}
            {!plan.activo && (
              <Badge>
                <EyeOff size={12} /> Oculto
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-neutral-400">{textoDuracion(plan)}</p>
        </div>
        <div className="flex flex-col">
          <button onClick={onSubir} disabled={primero} aria-label="Subir" className="rounded p-1 text-neutral-500 hover:bg-white/5 hover:text-white disabled:opacity-20">
            <ArrowUp size={16} />
          </button>
          <button onClick={onBajar} disabled={ultimo} aria-label="Bajar" className="rounded p-1 text-neutral-500 hover:bg-white/5 hover:text-white disabled:opacity-20">
            <ArrowDown size={16} />
          </button>
        </div>
      </div>

      <p className="mt-3 text-3xl font-extrabold tabular-nums text-white">{formatoPesos(plan.precio)}</p>
      {plan.descripcion && <p className="mt-2 text-sm text-neutral-300">{plan.descripcion}</p>}
      {plan.beneficios.length > 0 && (
        <ul className="mt-3 space-y-1.5 text-sm text-neutral-400">
          {plan.beneficios.map((b, i) => (
            <li key={i} className="flex gap-2">
              <Check size={16} className="mt-0.5 shrink-0 text-red-400" />
              {b}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-white/[0.03] p-3 text-xs">
        <div>
          <p className="text-neutral-500">Clientes con este plan</p>
          <p className="flex items-center gap-1 text-base font-semibold text-white">
            <Users size={14} className="text-neutral-500" /> {plan.clientesVigentes}
          </p>
        </div>
        <div>
          <p className="text-neutral-500">Cobrado este mes</p>
          <p className="text-base font-semibold tabular-nums text-white">{formatoPesos(plan.cobradoMes)}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2 pt-1">
        <Boton tamano="sm" onClick={onEditar}>
          <Pencil size={14} /> Editar
        </Boton>
        <Boton tamano="sm" variante="secundario" onClick={onVisible} title={plan.activo ? "Ocultar de la web y del pago" : "Mostrar en la web"}>
          {plan.activo ? <EyeOff size={14} /> : <Eye size={14} />}
          {plan.activo ? "Ocultar" : "Mostrar"}
        </Boton>
        <Boton tamano="sm" variante="fantasma" onClick={onBorrar} title="Borrar plan" className="ml-auto">
          <Trash2 size={14} />
        </Boton>
      </div>
    </section>
  );
}

type FormPlan = { nombre: string; precio: string; duracion: string; unidad: "dias" | "meses"; descripcion: string; beneficios: string; destacado: boolean; activo: boolean };

function EditorPlan({ plan, onCerrar, onGuardado }: { plan: Plan | null; onCerrar: () => void; onGuardado: () => void }) {
  const [form, setForm] = useState<FormPlan>({
    nombre: plan?.nombre ?? "",
    precio: plan ? String(plan.precio) : "",
    duracion: String(plan?.duracion ?? 1),
    unidad: plan?.unidad ?? "meses",
    descripcion: plan?.descripcion ?? "",
    beneficios: plan?.beneficios.join("\n") ?? "",
    destacado: plan?.destacado ?? false,
    activo: plan?.activo ?? true,
  });
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const cambiar = <K extends keyof FormPlan>(k: K, v: FormPlan[K]) => setForm((f) => ({ ...f, [k]: v }));

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    try {
      const cuerpo = {
        ...form,
        precio: Number(form.precio),
        duracion: Number(form.duracion),
        beneficios: form.beneficios.split("\n").map((b) => b.trim()).filter(Boolean),
      };
      await enviar(plan ? `/api/admin/planes/${plan.id}` : "/api/admin/planes", plan ? "PUT" : "POST", cuerpo);
      onGuardado();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  const duracionValida = Number(form.duracion) >= 1;

  return (
    <Modal abierto onCerrar={onCerrar} titulo={plan ? `Editar ${plan.nombre}` : "Nuevo plan"} ancho="max-w-2xl">
      <form onSubmit={guardar} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Nombre">
            <input required maxLength={40} value={form.nombre} onChange={(e) => cambiar("nombre", e.target.value)} className={claseInput} placeholder="Ej: Pase Libre" />
          </Campo>
          <Campo etiqueta="Precio">
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-neutral-500">$</span>
              <input
                required
                type="number"
                min={0}
                step="any"
                inputMode="decimal"
                value={form.precio}
                onChange={(e) => cambiar("precio", e.target.value)}
                className={cx(claseInput, "pl-7")}
                placeholder="12000"
              />
            </div>
          </Campo>
        </div>
        <Campo etiqueta="Duración" ayuda={duracionValida ? `Al pagarlo, la cuota se extiende ${textoDuracion({ duracion: Number(form.duracion), unidad: form.unidad })}.` : undefined}>
          <div className="flex gap-2">
            <input required type="number" min={1} max={1000} value={form.duracion} onChange={(e) => cambiar("duracion", e.target.value)} className={cx(claseInput, "w-28")} />
            <select value={form.unidad} onChange={(e) => cambiar("unidad", e.target.value as FormPlan["unidad"])} className={claseInput}>
              <option value="dias">días</option>
              <option value="meses">meses</option>
            </select>
          </div>
        </Campo>
        <Campo etiqueta="Descripción corta" ayuda="Opcional. Una línea que se ve debajo del precio.">
          <input maxLength={200} value={form.descripcion} onChange={(e) => cambiar("descripcion", e.target.value)} className={claseInput} placeholder="Ej: Entrená cuando quieras, sin límites." />
        </Campo>
        <Campo etiqueta="Qué incluye" ayuda="Un beneficio por renglón (máx. 12).">
          <textarea
            rows={5}
            value={form.beneficios}
            onChange={(e) => cambiar("beneficios", e.target.value)}
            className={claseInput}
            placeholder={"Acceso libre de lunes a sábado\nRutina personalizada\nZona de peso libre y funcional"}
          />
        </Campo>
        <div className="grid gap-3 sm:grid-cols-2">
          <Casilla activo={form.destacado} onCambiar={(v) => cambiar("destacado", v)} titulo="Destacado" texto="Se resalta en la web como el más elegido." />
          <Casilla activo={form.activo} onCambiar={(v) => cambiar("activo", v)} titulo="Visible" texto="Se ve en la web y se puede pagar." />
        </div>
        <MensajeError>{error}</MensajeError>
        <div className="flex justify-end gap-2 pt-2">
          <Boton type="button" variante="secundario" onClick={onCerrar}>
            Cancelar
          </Boton>
          <Boton type="submit" cargando={guardando}>
            {plan ? "Guardar cambios" : "Crear plan"}
          </Boton>
        </div>
      </form>
    </Modal>
  );
}

function Casilla({ activo, onCambiar, titulo, texto }: { activo: boolean; onCambiar: (v: boolean) => void; titulo: string; texto: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      onClick={() => onCambiar(!activo)}
      className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3 text-left transition hover:bg-white/[0.04]"
    >
      <span>
        <span className="block text-sm font-medium text-white">{titulo}</span>
        <span className="block text-xs text-neutral-400">{texto}</span>
      </span>
      <span className={cx("relative h-6 w-11 shrink-0 rounded-full transition", activo ? "bg-red-600" : "bg-white/10")}>
        <span className={cx("absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-all", activo ? "left-6" : "left-1")} />
      </span>
    </button>
  );
}

const REDONDEOS = [
  { valor: 1, texto: "Sin redondear" },
  { valor: 100, texto: "A $100" },
  { valor: 500, texto: "A $500" },
  { valor: 1000, texto: "A $1.000" },
];

function AjustePrecios({ planes, onCerrar, onGuardado }: { planes: Plan[]; onCerrar: () => void; onGuardado: () => void }) {
  const [porcentaje, setPorcentaje] = useState("10");
  const [redondeo, setRedondeo] = useState(100);
  const [elegidos, setElegidos] = useState<Set<string>>(new Set(planes.map((p) => p.id)));
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const pct = Number(porcentaje) || 0;
  const nuevo = (precio: number) => Math.max(0, Math.round((precio * (1 + pct / 100)) / redondeo) * redondeo);

  const alternar = (id: string) =>
    setElegidos((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const guardar = async () => {
    setGuardando(true);
    setError(null);
    try {
      await enviar("/api/admin/planes/ajuste", "POST", { porcentaje: pct, redondeo, ids: [...elegidos] });
      onGuardado();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal abierto onCerrar={onCerrar} titulo="Aumentar precios" descripcion="Actualizá varios planes de una vez. Para bajar, poné un porcentaje negativo." ancho="max-w-xl">
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Porcentaje">
            <div className="relative">
              <input type="number" step="any" value={porcentaje} onChange={(e) => setPorcentaje(e.target.value)} className={cx(claseInput, "pr-8")} />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-neutral-500">%</span>
            </div>
          </Campo>
          <Campo etiqueta="Redondear">
            <select value={redondeo} onChange={(e) => setRedondeo(Number(e.target.value))} className={claseInput}>
              {REDONDEOS.map((r) => (
                <option key={r.valor} value={r.valor}>
                  {r.texto}
                </option>
              ))}
            </select>
          </Campo>
        </div>
        <ul className="divide-y divide-white/5 rounded-xl border border-white/5">
          {planes.map((p) => {
            const si = elegidos.has(p.id);
            return (
              <li key={p.id}>
                <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm">
                  <input type="checkbox" checked={si} onChange={() => alternar(p.id)} className="h-4 w-4 accent-red-600" />
                  <span className="flex-1 text-neutral-200">{p.nombre}</span>
                  <span className="tabular-nums text-neutral-500">{formatoPesos(p.precio)}</span>
                  <span className={cx("w-28 text-right font-semibold tabular-nums", si ? "text-white" : "text-neutral-600")}>{si ? formatoPesos(nuevo(p.precio)) : "sin cambio"}</span>
                </label>
              </li>
            );
          })}
        </ul>
        <MensajeError>{error}</MensajeError>
        <div className="flex justify-end gap-2">
          <Boton variante="secundario" onClick={onCerrar}>
            Cancelar
          </Boton>
          <Boton onClick={guardar} cargando={guardando} disabled={!pct || elegidos.size === 0}>
            Aplicar a {elegidos.size} {elegidos.size === 1 ? "plan" : "planes"}
          </Boton>
        </div>
      </div>
    </Modal>
  );
}

function FormDatosPago() {
  const { data, cargando, error } = useApi<{ datosPago: DatosPagoVista }>("/api/admin/datos-pago");
  if (cargando && !data) return <Cargando />;
  if (error || !data) return <MensajeError>{error}</MensajeError>;
  return <FormDatosPagoCargado inicial={data.datosPago} />;
}

function FormDatosPagoCargado({ inicial }: { inicial: DatosPagoVista }) {
  const [form, setForm] = useState(inicial);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guardado, setGuardado] = useState(false);
  const cambiar = (k: keyof DatosPagoVista, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setGuardado(false);
  };

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    try {
      const r = await enviar<{ datosPago: DatosPagoVista }>("/api/admin/datos-pago", "PUT", form);
      setForm(r.datosPago);
      setGuardado(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <form onSubmit={guardar} className="grid gap-6 lg:grid-cols-5">
      <Card titulo="Datos para transferencias" className="lg:col-span-3">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Alias">
            <input maxLength={40} value={form.pagoAlias} onChange={(e) => cambiar("pagoAlias", e.target.value)} className={claseInput} placeholder="wolf.gym.jujuy" />
          </Campo>
          <Campo etiqueta="CBU / CVU" ayuda="22 números.">
            <input inputMode="numeric" value={form.pagoCbu} onChange={(e) => cambiar("pagoCbu", e.target.value)} className={claseInput} placeholder="0000003100012345678901" />
          </Campo>
          <Campo etiqueta="Titular de la cuenta">
            <input maxLength={80} value={form.pagoTitular} onChange={(e) => cambiar("pagoTitular", e.target.value)} className={claseInput} placeholder="Nombre y apellido" />
          </Campo>
          <Campo etiqueta="Banco o billetera">
            <input maxLength={60} value={form.pagoBanco} onChange={(e) => cambiar("pagoBanco", e.target.value)} className={claseInput} placeholder="Mercado Pago, Banco Macro..." />
          </Campo>
          <Campo etiqueta="CUIT / CUIL" ayuda="Opcional.">
            <input inputMode="numeric" value={form.pagoCuit} onChange={(e) => cambiar("pagoCuit", e.target.value)} className={claseInput} placeholder="20-12345678-9" />
          </Campo>
          <Campo etiqueta="WhatsApp del gimnasio" ayuda="Con código de país, sin + ni espacios.">
            <input inputMode="numeric" value={form.whatsapp} onChange={(e) => cambiar("whatsapp", e.target.value)} className={claseInput} placeholder="5493884123456" />
          </Campo>
          <div className="sm:col-span-2">
            <Campo etiqueta="Indicaciones para el cliente" ayuda="Se muestra arriba de los datos al pagar.">
              <textarea rows={3} maxLength={300} value={form.pagoNota} onChange={(e) => cambiar("pagoNota", e.target.value)} className={claseInput} />
            </Campo>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
          {error && <p className="text-sm text-red-400">{error}</p>}
          {guardado && !error && (
            <p className="flex items-center gap-1.5 text-sm text-emerald-400">
              <Check size={16} /> Guardado
            </p>
          )}
          <Boton type="submit" cargando={guardando}>
            Guardar datos
          </Boton>
        </div>
      </Card>
      <Card titulo="Así lo ve el cliente" className="lg:col-span-2">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
          <Landmark size={18} className="text-red-400" /> Pagá por transferencia
        </div>
        {form.pagoNota && <p className="mb-3 text-sm text-neutral-400">{form.pagoNota}</p>}
        <DatosTransferencia datos={{ ...form, pagoCbu: form.pagoCbu.replace(/\D/g, ""), pagoCuit: form.pagoCuit.replace(/\D/g, "") }} monto={formatoPesos(12000)} />
      </Card>
    </form>
  );
}
