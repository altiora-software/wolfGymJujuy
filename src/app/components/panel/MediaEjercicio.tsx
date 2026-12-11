// Ícono, imagen y video de un ejercicio (panel del cliente, editor de rutinas, catálogo e ingreso).
import { createElement } from "react";
import { Activity, BicepsFlexed, CircleDot, Dumbbell, ExternalLink, Footprints, HandFist, HeartPulse, Layers, PersonStanding, Target, type LucideIcon } from "lucide-react";
import { busquedaYoutube, esArchivoVideo, idYoutube, type Grupo } from "@/lib/ejercicios";
import { cx } from "./ui";

export type MediaEjercicio = {
  grupo: string;
  imagen: string | null;
  videoUrl: string | null;
  descripcion: string | null;
};

const ICONOS: Record<Grupo, LucideIcon> = {
  pecho: HandFist,
  espalda: Layers,
  piernas: Footprints,
  gluteos: PersonStanding,
  hombros: Target,
  brazos: BicepsFlexed,
  abdomen: CircleDot,
  cardio: HeartPulse,
  general: Dumbbell,
};

export function iconoGrupo(grupo: string | null | undefined): LucideIcon {
  return ICONOS[grupo as Grupo] ?? Activity;
}

/** Imagen del ejercicio o, si no tiene, el ícono de su grupo muscular. */
export function MiniaturaEjercicio({
  media,
  nombre,
  className = "h-12 w-12",
  iconoSize = 20,
}: {
  media: Pick<MediaEjercicio, "grupo" | "imagen"> | null | undefined;
  nombre: string;
  className?: string;
  iconoSize?: number;
}) {
  if (media?.imagen) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- imágenes de links externos o subidas, sin dominios fijos
      <img src={media.imagen} alt={nombre} loading="lazy" className={cx("shrink-0 rounded-lg bg-white/5 object-cover", className)} />
    );
  }
  return (
    <span className={cx("flex shrink-0 items-center justify-center rounded-lg bg-red-600/10 text-red-400 ring-1 ring-red-500/20", className)}>
      {createElement(media ? iconoGrupo(media.grupo) : Dumbbell, { size: iconoSize })}
    </span>
  );
}

/** Video de YouTube embebido, archivo de video, o link para buscar la técnica en YouTube. */
export function VideoEjercicio({ url, nombre }: { url: string | null | undefined; nombre: string }) {
  const yt = idYoutube(url);
  if (yt) {
    return (
      <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${yt}?rel=0`}
          title={`Video: ${nombre}`}
          className="h-full w-full"
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          loading="lazy"
        />
      </div>
    );
  }
  if (url && esArchivoVideo(url)) {
    return <video src={url} controls playsInline preload="metadata" className="aspect-video w-full rounded-xl bg-black" />;
  }
  return (
    <a
      href={url || busquedaYoutube(nombre)}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 px-3 py-2 text-xs font-medium text-neutral-200 ring-1 ring-white/10 transition hover:bg-white/10"
    >
      <ExternalLink size={14} /> {url ? "Ver video" : "Buscar la técnica en YouTube"}
    </a>
  );
}
