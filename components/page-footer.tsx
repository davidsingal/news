import { formatDateTime } from "../lib/format.ts";

export function PageFooter({ failedSources }: { failedSources: string[] }) {
  return (
    <footer className="page-footer">
      <p>Actualizado el {formatDateTime(Date.now())}. Titulares y fotos pertenecen a cada medio.</p>
      {failedSources.length > 0 && <p>Sin respuesta en esta actualización: {failedSources.join(", ")}.</p>}
    </footer>
  );
}
