"use client";

import { useState, useEffect, useCallback } from "react";
import { scheduleDbSync } from "@/lib/db-sync";

export const GALLERY_STORAGE_KEY = "degepe_gallery_v1";
export const GALLERY_EVENT = "degepe:gallery-updated";
const GALLERY_LIKES_LOCAL_KEY = "degepe_gallery_liked_ids_v1";

export const DEFAULT_GALLERY_CATEGORIES = [
  "Highlights",
  "Creators",
  "Events",
  "Battles",
  "Awards",
  "Behind the Scenes",
  "Campaigns",
  "Community",
] as const;

export interface GalleryItem {
  id: string;
  title: string;
  caption?: string;
  imageUrl: string;
  width?: number;
  height?: number;
  aspectRatio?: number;
  orientation?: "square" | "horizontal" | "vertical";
  category: string;
  tags: string[];
  credit?: string;
  location?: string;
  externalUrl?: string;
  externalLabel?: string;
  featured: boolean;
  isPublished: boolean;
  displayOrder: number;
  likes: number;
  createdAt: string;
  updatedAt: string;
}

export interface GallerySettings {
  pageTitle: string;
  pageSubtitle: string;
  categories: string[];
  showCaptionsOnCards: boolean;
  showDownloadButton: boolean;
  defaultColumnsDesktop: 3 | 4 | 5;
}

export interface GalleryState {
  settings: GallerySettings;
  items: GalleryItem[];
}

export const DEFAULT_GALLERY_SETTINGS: GallerySettings = {
  pageTitle: "Degepe Gallery",
  pageSubtitle:
    "A curated Pinterest-style visual archive of creator milestones, battles, campaigns, awards, and behind-the-scenes moments in every frame size.",
  categories: [...DEFAULT_GALLERY_CATEGORIES],
  showCaptionsOnCards: true,
  showDownloadButton: false,
  defaultColumnsDesktop: 4,
};

export const DEFAULT_GALLERY_STATE: GalleryState = {
  settings: DEFAULT_GALLERY_SETTINGS,
  items: [],
};

function readGalleryState(): GalleryState {
  if (typeof window === "undefined") return DEFAULT_GALLERY_STATE;
  try {
    const raw = window.localStorage.getItem(GALLERY_STORAGE_KEY);
    if (!raw) return DEFAULT_GALLERY_STATE;
    const parsed = JSON.parse(raw) as Partial<GalleryState>;
    const cats = Array.isArray(parsed.settings?.categories) && parsed.settings.categories.length > 0
      ? parsed.settings.categories
      : [...DEFAULT_GALLERY_CATEGORIES];
    return {
      settings: {
        ...DEFAULT_GALLERY_SETTINGS,
        ...(parsed.settings ?? {}),
        categories: cats,
      },
      items: Array.isArray(parsed.items) ? parsed.items : [],
    };
  } catch {
    return DEFAULT_GALLERY_STATE;
  }
}

function readLocalLikedIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(GALLERY_LIKES_LOCAL_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalLikedIds(ids: string[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(GALLERY_LIKES_LOCAL_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

function writeGalleryState(next: GalleryState, sync = true) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(GALLERY_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(GALLERY_EVENT));
    if (sync) {
      scheduleDbSync(GALLERY_STORAGE_KEY, next);
    }
  } catch {
    // ignore storage errors
  }
}

export function useGalleryStore() {
  const [state, setState] = useState<GalleryState>(DEFAULT_GALLERY_STATE);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setState(readGalleryState());
    setLikedIds(readLocalLikedIds());
    setHydrated(true);
    const sync = () => {
      setState(readGalleryState());
      setLikedIds(readLocalLikedIds());
    };
    window.addEventListener(GALLERY_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(GALLERY_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const updateSettings = useCallback((patch: Partial<GallerySettings>) => {
    const curr = readGalleryState();
    const next: GalleryState = {
      ...curr,
      settings: { ...curr.settings, ...patch },
    };
    setState(next);
    writeGalleryState(next);
  }, []);

  const addItem = useCallback(
    (input: Omit<GalleryItem, "id" | "likes" | "createdAt" | "updatedAt" | "displayOrder"> & { displayOrder?: number }) => {
      const curr = readGalleryState();
      const now = new Date().toISOString();
      const item: GalleryItem = {
        ...input,
        id: `gal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        displayOrder: input.displayOrder ?? curr.items.length,
        likes: 0,
        createdAt: now,
        updatedAt: now,
      };
      const next: GalleryState = {
        ...curr,
        items: [item, ...curr.items],
      };
      setState(next);
      writeGalleryState(next);
      return item;
    },
    []
  );

  const updateItem = useCallback((id: string, patch: Partial<GalleryItem>) => {
    const curr = readGalleryState();
    const next: GalleryState = {
      ...curr,
      items: curr.items.map((item) =>
        item.id === id ? { ...item, ...patch, updatedAt: new Date().toISOString() } : item
      ),
    };
    setState(next);
    writeGalleryState(next);
  }, []);

  const deleteItem = useCallback((id: string) => {
    const curr = readGalleryState();
    const next: GalleryState = {
      ...curr,
      items: curr.items.filter((item) => item.id !== id),
    };
    setState(next);
    writeGalleryState(next);
  }, []);

  const toggleLike = useCallback((id: string) => {
    const currLiked = readLocalLikedIds();
    const alreadyLiked = currLiked.includes(id);
    const nextLiked = alreadyLiked
      ? currLiked.filter((x) => x !== id)
      : [...currLiked, id];
    writeLocalLikedIds(nextLiked);
    setLikedIds(nextLiked);

    const curr = readGalleryState();
    const next: GalleryState = {
      ...curr,
      items: curr.items.map((item) =>
        item.id === id
          ? { ...item, likes: Math.max(0, (item.likes ?? 0) + (alreadyLiked ? -1 : 1)) }
          : item
      ),
    };
    setState(next);
    // Keep public likes local unless admin edits; prevents anonymous 403 sync errors
    writeGalleryState(next, false);
  }, []);

  return {
    gallery: state,
    likedIds,
    hydrated,
    updateSettings,
    addItem,
    updateItem,
    deleteItem,
    toggleLike,
  };
}
