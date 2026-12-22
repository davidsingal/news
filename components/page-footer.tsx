import { formatDateTime } from "../lib/format.ts";

interface Props {
  failedSources: string[];
  savedSources: string[];
  refreshedAt: number;
}

export function PageFooter({ failedSources, savedSources, refreshedAt }: Props) {
  return (
    <footer className="page-footer">
      <p>Noticias actualizadas el {formatDateTime(refreshedAt)}. Titulares y fotos pertenecen a cada medio.</p>
      <p>
        Las traducciones y los textos de las noticias con varios medios los escribe una IA a partir de sus titulares y
        resúmenes, y pueden tener errores. Si aún no hay texto, se muestra el titular original.
      </p>
      {savedSources.length > 0 && <p>Con noticias de una lectura anterior, porque no respondieron: {savedSources.join(", ")}.</p>}
      {failedSources.length > 0 && <p>Sin respuesta en esta actualización: {failedSources.join(", ")}.</p>}
    </footer>
  );
}
