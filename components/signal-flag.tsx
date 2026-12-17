import type { SectionId } from "../lib/types.ts";

const RED = "#d0202e";
const BLUE = "#14489c";
const YELLOW = "#f7c600";
const WHITE = "#ffffff";

/** International maritime signal flags. See docs/especificaciones.md for the letter of each section. */
const FLAGS: Record<SectionId, React.ReactNode> = {
  // V
  venturada: (
    <>
      <path fill={WHITE} d="M0 0h24v24H0z" />
      <path stroke={RED} strokeWidth="5" d="M0 0l24 24M24 0L0 24" />
    </>
  ),
  // T
  tarragona: (
    <>
      <path fill={RED} d="M0 0h8v24H0z" />
      <path fill={WHITE} d="M8 0h8v24H8z" />
      <path fill={BLUE} d="M16 0h8v24h-8z" />
    </>
  ),
  // N
  nacional: (
    <>
      <path fill={WHITE} d="M0 0h24v24H0z" />
      <path
        fill={BLUE}
        d="M0 0h6v6H0zM12 0h6v6h-6zM6 6h6v6H6zM18 6h6v6h-6zM0 12h6v6H0zM12 12h6v6h-6zM6 18h6v6H6zM18 18h6v6h-6z"
      />
    </>
  ),
  // I
  internacional: (
    <>
      <path fill={YELLOW} d="M0 0h24v24H0z" />
      <circle cx="12" cy="12" r="5.5" fill="#111" />
    </>
  ),
  // F
  futbol: (
    <>
      <path fill={WHITE} d="M0 0h24v24H0z" />
      <path fill={RED} d="M12 0l12 12-12 12L0 12z" />
    </>
  ),
  // M
  nautica: (
    <>
      <path fill={BLUE} d="M0 0h24v24H0z" />
      <path stroke={WHITE} strokeWidth="5" d="M0 0l24 24M24 0L0 24" />
    </>
  ),
  // E
  tecnologia: (
    <>
      <path fill={BLUE} d="M0 0h24v12H0z" />
      <path fill={RED} d="M0 12h24v12H0z" />
    </>
  ),
  // P
  programacion: (
    <>
      <path fill={BLUE} d="M0 0h24v24H0z" />
      <path fill={WHITE} d="M8 8h8v8H8z" />
    </>
  ),
};

export function SignalFlag({ section }: { section: SectionId }) {
  return (
    <svg className="flag" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {FLAGS[section]}
    </svg>
  );
}
