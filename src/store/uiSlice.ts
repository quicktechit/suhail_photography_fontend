import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { Lang, PackageName } from "../data";

export const LANG_KEY = "suhail-lang-v2";

export interface Viewport {
  /** <= 760px */
  mobile: boolean;
  /** <= 768px */
  small: boolean;
  /** <= 1024px */
  tablet: boolean;
}

export const readViewport = (): Viewport => ({
  mobile: window.innerWidth <= 760,
  small: window.innerWidth <= 768,
  tablet: window.innerWidth <= 1024,
});

const readLang = (): Lang => {
  try {
    return localStorage.getItem(LANG_KEY) === "en" ? "en" : "ar";
  } catch {
    return "ar";
  }
};

const uiSlice = createSlice({
  name: "ui",
  initialState: () => ({
    lang: readLang(),
    viewport: readViewport(),
    scrolled: false,
    menuOpen: false,
    booking: { open: false, sent: false, pkg: "" as PackageName },
  }),
  reducers: {
    toggleLang: (s) => {
      s.lang = s.lang === "en" ? "ar" : "en";
    },
    setViewport: (s, a: PayloadAction<Viewport>) => {
      const v = a.payload;
      // Keep the same object unless a breakpoint changed, to avoid re-renders.
      if (v.mobile !== s.viewport.mobile || v.small !== s.viewport.small || v.tablet !== s.viewport.tablet) {
        s.viewport = v;
      }
    },
    setScrolled: (s, a: PayloadAction<boolean>) => {
      s.scrolled = a.payload;
    },
    setMenuOpen: (s, a: PayloadAction<boolean>) => {
      s.menuOpen = a.payload;
    },
    openBooking: (s, a: PayloadAction<PackageName | undefined>) => {
      if (a.payload) s.booking.pkg = a.payload;
      s.booking.open = true;
      s.menuOpen = false;
    },
    closeBooking: (s) => {
      s.booking.open = false;
    },
    setBookingPackage: (s, a: PayloadAction<PackageName>) => {
      s.booking.pkg = a.payload;
    },
    setBookingSent: (s, a: PayloadAction<boolean>) => {
      s.booking.sent = a.payload;
    },
  },
});

export const {
  toggleLang,
  setViewport,
  setScrolled,
  setMenuOpen,
  openBooking,
  closeBooking,
  setBookingPackage,
  setBookingSent,
} = uiSlice.actions;
export default uiSlice.reducer;
