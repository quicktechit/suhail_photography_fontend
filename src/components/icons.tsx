import type { ReactNode } from "react";
import type { Style } from "../theme";

export interface IconProps {
  size?: number;
  stroke?: number;
  /** Mirror horizontally for right-to-left layouts. */
  flip?: boolean;
  style?: Style;
}

const icon = (paths: ReactNode) =>
  function Icon({ size = 16, stroke = 1.8, flip, style }: IconProps) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        style={{ flexShrink: 0, ...(flip ? { transform: "scaleX(-1)" } : null), ...style }}
      >
        {paths}
      </svg>
    );
  };

export const ArrowIcon = icon(
  <>
    <path d="M5 12h14" />
    <path d="m13 5 7 7-7 7" />
  </>,
);
export const BackArrowIcon = icon(
  <>
    <path d="M19 12H5" />
    <path d="m11 19-7-7 7-7" />
  </>,
);
export const CalendarIcon = icon(
  <>
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <path d="M16 2v4M8 2v4M3 10h18" />
  </>,
);
export const FaceIcon = icon(
  <>
    <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01" />
  </>,
);
export const FaceScanIcon = icon(
  <>
    <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" />
    <circle cx="12" cy="10" r="3" />
    <path d="M7.5 17.5a5 5 0 0 1 9 0" />
  </>,
);
export const DownloadIcon = icon(
  <>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <path d="m7 10 5 5 5-5M12 15V3" />
  </>,
);
export const ShieldIcon = icon(
  <>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
  </>,
);
export const ShieldCheckIcon = icon(
  <>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <path d="m9 12 2 2 4-4" />
  </>,
);
export const SearchIcon = icon(
  <>
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </>,
);
export const PinIcon = icon(
  <>
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
    <circle cx="12" cy="10" r="3" />
  </>,
);
export const ImageIcon = icon(
  <>
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <circle cx="9" cy="9" r="2" />
    <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
  </>,
);
export const CameraIcon = icon(
  <>
    <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
    <circle cx="12" cy="13" r="3" />
  </>,
);
export const RetryIcon = icon(
  <>
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5" />
  </>,
);
export const CloseIcon = icon(
  <>
    <path d="M18 6 6 18M6 6l12 12" />
  </>,
);

export function EyeMark({ width = 26 }: { width?: number }) {
  return (
    <svg
      width={width}
      height={(width * 22) / 32}
      viewBox="0 0 32 22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      aria-hidden="true"
    >
      <path d="M2 11C5.5 4.8 10.4 2 16 2s10.5 2.8 14 9c-3.5 6.2-8.4 9-14 9S5.5 17.2 2 11Z" />
      <circle cx="16" cy="11" r="4" />
    </svg>
  );
}
