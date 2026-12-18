import { formatDateTime } from "../lib/format.ts";

export function PageFooter({ failedSources, savedSources }: { failedSources: string[]; savedSources: string[] }) {
  return (
    <footer className="page-footer">
      <p>Actualizado el {formatDateTime(Date.now())}. Titulares y fotos pertenecen a cada medio.</p>
      {savedSources.length > 0 && <p>Con la última copia guardada, porque no responden: {savedSources.join(", ")}.</p>}
      {failedSources.length > 0 && <p>Sin respuesta en esta actualización: {failedSources.join(", ")}.</p>}
    </footer>
  );
}
