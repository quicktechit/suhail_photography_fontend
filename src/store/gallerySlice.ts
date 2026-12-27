import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { ApiError, fetchEventDetail, fetchEvents, fetchPackages, verifyEventPin } from "../api/client";
import type { Album, Package } from "../data";

export type LoadStatus = "idle" | "loading" | "succeeded" | "failed";
export type DetailStatus =
  | "idle"
  | "loading"
  | "succeeded"
  | "pin_required"
  | "qr_required"
  | "qr_invalid"
  | "qr_expired"
  | "not_found"
  | "failed";

export const loadEvents = createAsyncThunk("gallery/loadEvents", async (query?: string) => {
  return await fetchEvents(query);
});

export const loadEventDetail = createAsyncThunk(
  "gallery/loadEventDetail",
  async ({ slug, qrToken }: { slug: string; qrToken?: string }, { rejectWithValue }) => {
    try {
      return await fetchEventDetail(slug, qrToken);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 403 && err.code === "pin_required") {
          return rejectWithValue({ slug, status: "pin_required" as const });
        }
        if (err.status === 403 && err.code === "qr_required") {
          return rejectWithValue({ slug, status: "qr_required" as const });
        }
        if (err.status === 403 && err.code === "qr_invalid") {
          return rejectWithValue({ slug, status: "qr_invalid" as const });
        }
        if ((err.status === 403 || err.status === 410) && err.code === "qr_expired") {
          return rejectWithValue({ slug, status: "qr_expired" as const });
        }
        if (err.status === 404) {
          return rejectWithValue({ slug, status: "not_found" as const });
        }
        return rejectWithValue({ slug, status: "failed" as const });
      }
      return rejectWithValue({ slug, status: "failed" as const });
    }
  },
);

export const unlockEventWithPin = createAsyncThunk(
  "gallery/unlockEventWithPin",
  async ({ slug, pin }: { slug: string; pin: string }, { rejectWithValue }) => {
    try {
      await verifyEventPin(slug, pin);
      return await fetchEventDetail(slug);
    } catch (err) {
      if (err instanceof ApiError) {
        return rejectWithValue(err.message);
      }
      return rejectWithValue("Unable to verify PIN.");
    }
  },
);

export const loadPackages = createAsyncThunk("gallery/loadPackages", async () => {
  return await fetchPackages();
});

const gallerySlice = createSlice({
  name: "gallery",
  initialState: {
    query: "",
    lightbox: null as number | null,
    events: [] as Album[],
    eventsStatus: "idle" as LoadStatus,
    eventDetails: {} as Record<string, Album>,
    eventDetailStatus: {} as Record<string, DetailStatus>,
    packages: [] as Package[],
    packagesStatus: "idle" as LoadStatus,
  },
  reducers: {
    setQuery: (s, a: PayloadAction<string>) => {
      s.query = a.payload;
    },
    openPhoto: (s, a: PayloadAction<number>) => {
      s.lightbox = a.payload;
    },
    stepPhoto: (s, a: PayloadAction<{ step: 1 | -1; total: number }>) => {
      if (s.lightbox === null) return;
      const { step, total } = a.payload;
      s.lightbox = (s.lightbox + step + total) % total;
    },
    closePhoto: (s) => {
      s.lightbox = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadEvents.pending, (s) => {
        s.eventsStatus = "loading";
      })
      .addCase(loadEvents.fulfilled, (s, a) => {
        s.eventsStatus = "succeeded";
        s.events = a.payload;
      })
      .addCase(loadEvents.rejected, (s) => {
        s.eventsStatus = "failed";
      })
      .addCase(loadEventDetail.pending, (s, a) => {
        s.eventDetailStatus[a.meta.arg.slug] = "loading";
      })
      .addCase(loadEventDetail.fulfilled, (s, a) => {
        s.eventDetails[a.meta.arg.slug] = a.payload;
        s.eventDetailStatus[a.meta.arg.slug] = "succeeded";
        s.eventDetails[a.payload.id] = a.payload;
        s.eventDetailStatus[a.payload.id] = "succeeded";
        if (a.payload.uuid) {
          s.eventDetails[a.payload.uuid] = a.payload;
          s.eventDetailStatus[a.payload.uuid] = "succeeded";
        }
      })
      .addCase(loadEventDetail.rejected, (s, a) => {
        const payload = a.payload as { slug: string; status: DetailStatus } | undefined;
        if (payload) {
          s.eventDetailStatus[payload.slug] = payload.status;
        }
      })
      .addCase(unlockEventWithPin.fulfilled, (s, a) => {
        s.eventDetails[a.meta.arg.slug] = a.payload;
        s.eventDetailStatus[a.meta.arg.slug] = "succeeded";
        s.eventDetails[a.payload.id] = a.payload;
        s.eventDetailStatus[a.payload.id] = "succeeded";
        if (a.payload.uuid) {
          s.eventDetails[a.payload.uuid] = a.payload;
          s.eventDetailStatus[a.payload.uuid] = "succeeded";
        }
      })
      .addCase(loadPackages.pending, (s) => {
        s.packagesStatus = "loading";
      })
      .addCase(loadPackages.fulfilled, (s, a) => {
        s.packagesStatus = "succeeded";
        s.packages = a.payload;
      })
      .addCase(loadPackages.rejected, (s) => {
        s.packagesStatus = "failed";
      });
  },
});

export const { setQuery, openPhoto, stepPhoto, closePhoto } = gallerySlice.actions;
export default gallerySlice.reducer;
