import type { CSSProperties } from "react";
import type { Viewport } from "./store/uiSlice";

export type Style = CSSProperties;

export const C = {
  ink: "#203c45",
  inkSoft: "#2b241e",
  inkMuted: "#655c52",
  ivory: "#f7f3eb",
  paper: "#fdfbf7",
  brass: "#d4a650",
  brassSoft: "#ebd096",
  brassDeep: "#8d6722",
  accent: "#1f5349",
  blueDeep: "#172c33",
  blueHover: "#294c57",
  terracotta: "#b56548",
  navy: "#0d1b2a",
  white: "#ffffff",
} as const;

export const FONT = {
  sans: '"Hanken Grotesk", "Tajawal", system-ui, -apple-system, sans-serif',
  rtl: '"Tajawal", "Hanken Grotesk", system-ui, sans-serif',
  serif: '"Cormorant Garamond", serif',
  display: '"Cormorant Garamond", "El Messiri", serif',
  mono: '"JetBrains Mono", monospace',
} as const;

export const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

export const gutter = ({ mobile }: Viewport) =>
  mobile ? "20px" : "max(5.5vw, calc((100vw - 1320px) / 2))";

export const columns = (n: number): Style => ({
  display: "grid",
  gridTemplateColumns: `repeat(${n}, 1fr)`,
});

/** 3 columns on desktop, 2 on tablet, 1 on phones. */
export const responsiveColumns = ({ mobile, tablet }: Viewport) =>
  columns(mobile ? 1 : tablet ? 2 : 3);

export const cover: Style = {
  width: "100%",
  height: "100%",
  objectFit: "cover",
  objectPosition: "center center",
};
