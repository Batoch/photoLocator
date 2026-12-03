import { useCallback, useEffect, useReducer, useRef } from "react";
import type { PhotoMeta, ReadResult } from "@/lib/exif";
import type { LatLon } from "@/lib/geo";
import { makePreview, type Preview } from "@/lib/preview";

export type PhotoStatus = "loading" | "located" | "noGps" | "error";

export interface PhotoEntry {
  id: string;
  /** Absent for a location opened from a shared link. */
  file?: File;
  status: PhotoStatus;
  meta?: PhotoMeta;
  /** undefined while it is being prepared, null when the format can't be shown. */
  preview?: Preview | null;
}

/** A request to show one photo on the map; `seq` changes on every click, even on the selected photo. */
export interface FocusRequest {
  id: string;
  seq: number;
}

interface State {
  photos: PhotoEntry[];
  selectedId: string | null;
  focus: FocusRequest | null;
}

type Action =
  | { type: "add"; photos: PhotoEntry[] }
  | { type: "update"; id: string; patch: Partial<PhotoEntry> }
  | { type: "remove"; id: string }
  | { type: "clear" }
  | { type: "select"; id: string };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "add":
      return {
        ...state,
        photos: [...state.photos, ...action.photos],
        selectedId: action.photos[0]?.id ?? state.selectedId,
      };
    case "update":
      return {
        ...state,
        photos: state.photos.map((p) => (p.id === action.id ? { ...p, ...action.patch } : p)),
      };
    case "remove": {
      const index = state.photos.findIndex((p) => p.id === action.id);
      const photos = state.photos.filter((p) => p.id !== action.id);
      const selectedId =
        state.selectedId === action.id ? (photos[Math.min(index, photos.length - 1)]?.id ?? null) : state.selectedId;
      return { ...state, photos, selectedId };
    }
    case "clear":
      return { photos: [], selectedId: null, focus: null };
    case "select":
      return { ...state, selectedId: action.id, focus: { id: action.id, seq: (state.focus?.seq ?? 0) + 1 } };
  }
}

/** Frees a photo's preview and marks it so late processing results are dropped. */
function release(photo: PhotoEntry, removed: Set<string>) {
  removed.add(photo.id);
  if (photo.preview) URL.revokeObjectURL(photo.preview.url);
}

let nextId = 0;
const newId = () => `p${++nextId}`;

export function locationOf(photo: PhotoEntry | undefined): LatLon | undefined {
  return photo?.meta?.location;
}

export function usePhotos() {
  const [state, dispatch] = useReducer(reducer, { photos: [], selectedId: null, focus: null });
  const photosRef = useRef(state.photos);
  useEffect(() => {
    photosRef.current = state.photos;
  }, [state.photos]);
  /** IDs that were removed while still being processed: their late results are discarded. */
  const removed = useRef(new Set<string>());

  const process = useCallback(async (id: string, file: File) => {
    let result: ReadResult;
    try {
      // The EXIF parser is loaded on first use to keep the initial page light.
      const { readPhoto } = await import("@/lib/exif");
      result = await readPhoto(file);
    } catch {
      // The parser could not be downloaded (offline before it was ever cached, network error).
      result = { ok: false };
    }
    if (removed.current.has(id)) return;
    const meta = result.ok ? result.meta : undefined;
    dispatch({
      type: "update",
      id,
      patch: { meta, status: !result.ok ? "error" : meta?.location ? "located" : "noGps" },
    });
    const preview = await makePreview(file, meta?.thumbnail);
    if (removed.current.has(id)) {
      if (preview) URL.revokeObjectURL(preview.url);
      return;
    }
    dispatch({ type: "update", id, patch: { preview } });
  }, []);

  const addFiles = useCallback(
    (files: File[]) => {
      const entries = files.map((file): PhotoEntry => ({ id: newId(), file, status: "loading" }));
      if (!entries.length) return;
      dispatch({ type: "add", photos: entries });
      for (const entry of entries) void process(entry.id, entry.file!);
    },
    [process],
  );

  const addLocation = useCallback((point: LatLon) => {
    const existing = photosRef.current.find(
      (p) => !p.file && p.meta?.location?.latitude === point.latitude && p.meta.location.longitude === point.longitude,
    );
    if (existing) return dispatch({ type: "select", id: existing.id });
    dispatch({
      type: "add",
      photos: [{ id: newId(), status: "located", meta: { hasExif: false, location: point }, preview: null }],
    });
  }, []);

  const remove = useCallback((id: string) => {
    const photo = photosRef.current.find((p) => p.id === id);
    if (photo) release(photo, removed.current);
    dispatch({ type: "remove", id });
  }, []);

  const clear = useCallback(() => {
    for (const photo of photosRef.current) release(photo, removed.current);
    dispatch({ type: "clear" });
  }, []);

  const select = useCallback((id: string) => dispatch({ type: "select", id }), []);

  const selected = state.photos.find((p) => p.id === state.selectedId);
  return { photos: state.photos, selected, focus: state.focus, addFiles, addLocation, remove, clear, select };
}
