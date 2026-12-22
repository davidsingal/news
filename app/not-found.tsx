import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Página no encontrada" };

export default function NotFound() {
  return (
    <>
      <header className="section-header">
        <h1>No encontrada</h1>
        <p>Esta página no existe o ha cambiado de dirección.</p>
      </header>
      <p>
        <Link href="/" className="see-all">
          Volver a la portada
        </Link>
      </p>
    </>
  );
}
