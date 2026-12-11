"use client";
// Catálogo de ejercicios: imagen, video e ícono (grupo muscular) de cada uno.
// Lo que se carga acá se ve en las rutinas de todos los clientes.

import { useRef, useState } from "react";
import { Film, ImagePlus, Pencil, Plus, Search, Trash2, Upload } from "lucide-react";
import { Badge, Boton, Campo, Cargando, MensajeError, Modal, PageHeader, Vacio, claseInput, cx } from "@/app/components/panel/ui";
import { enviar, useApi } from "@/app/components/panel/useApi";
import { MiniaturaEjercicio, VideoEjercicio, iconoGrupo } from "@/app/components/panel/MediaEjercicio";
import { GRUPOS, claveEjercicio, type Grupo } from "@/lib/ejercicios";

type Ejercicio = {
  id: string;
  nombre: string;
  grupo: string;
  descripcion: string | null;
  imagen: string | null;
  videoUrl: string | null;
  usos: number;
};

type Form = { id: string | null; nombre: string; grupo: Grupo; descripcion: string; imagen: string; videoUrl: string };

const formVacio = (): Form => ({ id: null, nombre: "", grupo: "general", descripcion: "", imagen: "", videoUrl: "" });

/** Achica una foto en el navegador (lado mayor 480 px, WebP) para guardarla liviana. */
async function achicarFoto(archivo: File): Promise<string> {
  const url = URL.createObjectURL(archivo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const escala = Math.min(1, 480 / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * escala);
    canvas.height = Math.round(img.height * escala);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const webp = canvas.toDataURL("image/webp", 0.8);
    return webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function CatalogoEjercicios() {
  const { data, cargando, error, recargar } = useApi<{ ejercicios: Ejercicio[] }>("/api/ejercicios");
  const [busqueda, setBusqueda] = useState("");
  const [grupo, setGrupo] = useState<string | null>(null);
  const [form, setForm] = useState<Form | null>(null);

  if (cargando && !data) return <Cargando />;
  if (error || !data) return <MensajeError>{error}</MensajeError>;

  const q = claveEjercicio(busqueda);
  const lista = data.ejercicios.filter((e) => (!grupo || e.grupo === grupo) && (!q || claveEjercicio(e.nombre).includes(q)));
  const conImagen = data.ejercicios.filter((e) => e.imagen).length;
  const conVideo = data.ejercicios.filter((e) => e.videoUrl).length;

  return (
    <>
      <PageHeader
        titulo="Ejercicios"
        descripcion={`Cargá la imagen o GIF y el video de cada ejercicio: se muestran en las rutinas de los clientes. ${conImagen} de ${data.ejercicios.length} con imagen y ${conVideo} con video.`}
        acciones={
          <Boton onClick={() => setForm(formVacio())}>
            <Plus size={16} /> Nuevo ejercicio
          </Boton>
        }
      />

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative lg:w-72">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
          <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className={cx(claseInput, "pl-9")} placeholder="Buscar ejercicio..." />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setGrupo(null)}
            className={cx("rounded-full px-3 py-1 text-xs font-medium ring-1 transition", !grupo ? "bg-red-600 text-white ring-red-600" : "text-neutral-300 ring-white/10 hover:bg-white/5")}
          >
            Todos
          </button>
          {Object.entries(GRUPOS).map(([g, label]) => {
            const Icono = iconoGrupo(g);
            return (
              <button
                key={g}
                onClick={() => setGrupo(g)}
                className={cx(
                  "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium ring-1 transition",
                  grupo === g ? "bg-red-600 text-white ring-red-600" : "text-neutral-300 ring-white/10 hover:bg-white/5"
                )}
              >
                <Icono size={12} /> {label}
              </button>
            );
          })}
        </div>
      </div>

      {lista.length === 0 ? (
        <Vacio titulo="No hay ejercicios con ese filtro" descripcion="Probá con otro nombre o grupo, o cargá uno nuevo." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {lista.map((e) => (
            <button
              key={e.id}
              onClick={() =>
                setForm({ id: e.id, nombre: e.nombre, grupo: (e.grupo in GRUPOS ? e.grupo : "general") as Grupo, descripcion: e.descripcion ?? "", imagen: e.imagen ?? "", videoUrl: e.videoUrl ?? "" })
              }
              className="group flex items-center gap-3 rounded-2xl border border-white/5 bg-neutral-900/80 p-3 text-left transition hover:border-red-500/30"
            >
              <MiniaturaEjercicio media={e} nombre={e.nombre} className="h-16 w-16" iconoSize={26} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-white">{e.nombre}</p>
                <p className="text-xs text-neutral-500">
                  {GRUPOS[e.grupo as Grupo] ?? "General"}
                  {e.usos ? ` · en ${e.usos} ${e.usos === 1 ? "rutina" : "rutinas"}` : ""}
                </p>
                <div className="mt-1.5 flex gap-1.5">
                  {e.imagen ? <Badge tono="verde">Imagen</Badge> : <Badge>Sin imagen</Badge>}
                  {e.videoUrl ? <Badge tono="verde">Video</Badge> : <Badge>Sin video</Badge>}
                </div>
              </div>
              <Pencil size={16} className="shrink-0 text-neutral-600 group-hover:text-red-400" />
            </button>
          ))}
        </div>
      )}

      {form && (
        <FormEjercicio
          inicial={form}
          onCerrar={() => setForm(null)}
          onGuardado={async () => {
            setForm(null);
            await recargar();
          }}
        />
      )}
    </>
  );
}

function FormEjercicio({ inicial, onCerrar, onGuardado }: { inicial: Form; onCerrar: () => void; onGuardado: () => Promise<void> }) {
  const [f, setF] = useState<Form>(inicial);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const archivo = useRef<HTMLInputElement>(null);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }));

  const subir = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith("image/")) return setError("Elegí un archivo de imagen (JPG, PNG o WebP).");
    try {
      set("imagen", await achicarFoto(file));
    } catch {
      setError("No se pudo leer la imagen. Probá con otra.");
    }
  };

  const guardar = async () => {
    setGuardando(true);
    setError(null);
    try {
      const { id, ...datos } = f;
      await enviar(id ? `/api/ejercicios/${id}` : "/api/ejercicios", id ? "PATCH" : "POST", datos);
      await onGuardado();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  const borrar = async () => {
    if (!f.id || !window.confirm(`¿Borrar “${f.nombre}” del catálogo? Las rutinas lo conservan, pero sin imagen ni video.`)) return;
    setGuardando(true);
    try {
      await enviar(`/api/ejercicios/${f.id}`, "DELETE");
      await onGuardado();
    } catch (e) {
      setError((e as Error).message);
      setGuardando(false);
    }
  };

  const esFotoSubida = f.imagen.startsWith("data:") || f.imagen.startsWith("/api/");

  return (
    <Modal abierto onCerrar={onCerrar} titulo={f.id ? "Editar ejercicio" : "Nuevo ejercicio"} ancho="max-w-2xl">
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Nombre">
            <input value={f.nombre} onChange={(e) => set("nombre", e.target.value)} className={claseInput} placeholder="Ej: Press de banca" autoFocus={!f.id} />
          </Campo>
          <Campo etiqueta="Grupo muscular (define el ícono)">
            <select value={f.grupo} onChange={(e) => set("grupo", e.target.value as Grupo)} className={claseInput}>
              {Object.entries(GRUPOS).map(([g, label]) => (
                <option key={g} value={g}>
                  {label}
                </option>
              ))}
            </select>
          </Campo>
        </div>

        <Campo etiqueta="Cómo se hace (opcional)">
          <textarea
            value={f.descripcion}
            onChange={(e) => set("descripcion", e.target.value)}
            rows={2}
            className={claseInput}
            placeholder="Ej: espalda apoyada, bajar la barra al pecho y empujar sin despegar los glúteos."
          />
        </Campo>

        <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
          <p className="mb-3 flex items-center gap-2 text-sm font-medium text-neutral-200">
            <ImagePlus size={16} className="text-red-400" /> Imagen o GIF
          </p>
          <div className="flex items-start gap-4">
            <MiniaturaEjercicio media={{ grupo: f.grupo, imagen: f.imagen || null }} nombre={f.nombre || "Ejercicio"} className="h-24 w-24" iconoSize={32} />
            <div className="min-w-0 flex-1 space-y-2">
              <input
                value={esFotoSubida ? "" : f.imagen}
                onChange={(e) => set("imagen", e.target.value)}
                className={claseInput}
                placeholder={esFotoSubida ? "Foto subida ✓ (pegá un link para reemplazarla)" : "Pegá el link de una imagen o GIF (https://...)"}
              />
              <div className="flex flex-wrap gap-2">
                <Boton tamano="sm" variante="secundario" onClick={() => archivo.current?.click()}>
                  <Upload size={14} /> Subir foto
                </Boton>
                {f.imagen && (
                  <Boton tamano="sm" variante="fantasma" onClick={() => set("imagen", "")}>
                    <Trash2 size={14} /> Quitar imagen
                  </Boton>
                )}
              </div>
              <input ref={archivo} type="file" accept="image/*" className="hidden" onChange={(e) => subir(e.target.files?.[0])} />
              <p className="text-xs text-neutral-500">Las fotos se achican solas. Para que se mueva, pegá el link de un GIF.</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
          <p className="mb-3 flex items-center gap-2 text-sm font-medium text-neutral-200">
            <Film size={16} className="text-red-400" /> Video
          </p>
          <input
            value={f.videoUrl}
            onChange={(e) => set("videoUrl", e.target.value)}
            className={claseInput}
            placeholder="Link de YouTube (también Shorts) o de un archivo .mp4"
          />
          {f.videoUrl && (
            <div className="mt-3">
              <VideoEjercicio url={f.videoUrl} nombre={f.nombre} />
            </div>
          )}
          {!f.videoUrl && <p className="mt-2 text-xs text-neutral-500">Sin video, el cliente ve un botón para buscar la técnica en YouTube.</p>}
        </div>

        <MensajeError>{error}</MensajeError>

        <div className="flex flex-wrap items-center justify-between gap-2">
          {f.id ? (
            <Boton variante="peligro" onClick={borrar} disabled={guardando}>
              <Trash2 size={16} /> Borrar
            </Boton>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Boton variante="secundario" onClick={onCerrar}>
              Cancelar
            </Boton>
            <Boton onClick={guardar} cargando={guardando}>
              Guardar
            </Boton>
          </div>
        </div>
      </div>
    </Modal>
  );
}
