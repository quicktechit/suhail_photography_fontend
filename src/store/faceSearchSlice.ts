import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { FaceSearchMatch } from "../api/client";

export type Phase = "starting" | "live" | "error" | "scanning" | "done";
export type MatchError = "oneFace" | "search" | null;

const initialState = {
  phase: "starting" as Phase,
  previewUrl: null as string | null,
  extra: [] as string[],
  found: [] as FaceSearchMatch[],
  error: null as MatchError,
};

const faceSearchSlice = createSlice({
  name: "faceSearch",
  initialState,
  reducers: {
    cameraStarting: (s) => ({ ...initialState, extra: s.extra }),
    setPhase: (s, a: PayloadAction<Phase>) => {
      s.phase = a.payload;
    },
    scanStarted: (s, a: PayloadAction<string>) => {
      s.phase = "scanning";
      s.previewUrl = a.payload;
      s.found = [];
      s.error = null;
    },
    scanFinished: (s, a: PayloadAction<{ found?: FaceSearchMatch[]; error?: MatchError }>) => {
      s.phase = "done";
      s.found = a.payload.found ?? [];
      s.error = a.payload.error ?? null;
    },
    addExtraPhotos: (s, a: PayloadAction<string[]>) => {
      s.extra.push(...a.payload);
    },
    resetFaceSearch: () => initialState,
  },
});

export const { cameraStarting, setPhase, scanStarted, scanFinished, addExtraPhotos, resetFaceSearch } =
  faceSearchSlice.actions;
export default faceSearchSlice.reducer;
