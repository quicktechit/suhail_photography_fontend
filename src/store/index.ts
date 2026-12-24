import { configureStore } from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";
import ui, { LANG_KEY } from "./uiSlice";
import gallery from "./gallerySlice";
import faceSearch from "./faceSearchSlice";

export const store = configureStore({ reducer: { ui, gallery, faceSearch } });

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();

export const useLang = () => useAppSelector((s) => s.ui.lang);
export const useViewport = () => useAppSelector((s) => s.ui.viewport);

// Persist the language and mirror it onto <html>.
let lastLang: string | undefined;
const syncLang = () => {
  const { lang } = store.getState().ui;
  if (lang === lastLang) return;
  lastLang = lang;
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    /* storage unavailable */
  }
};
store.subscribe(syncLang);
syncLang();
