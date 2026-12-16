"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useCamera } from "./useCamera";

export type Shot = { id: string; label: string; tip: string };

/**
 * A local URL for showing a photo, released when the photo changes or the
 * screen goes away. Released a moment later, not at once: React's checks in
 * development run an effect's cleanup and then the effect again, and the URL
 * must still work after that.
 */
export function useObjectUrl(file: File | null) {
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  const current = useRef<string | null>(null);
  useEffect(() => {
    current.current = url;
    if (!url) return;
    return () => {
      current.current = null;
      setTimeout(() => {
        if (current.current !== url) URL.revokeObjectURL(url);
      }, 0);
    };
  }, [url]);
  return url;
}

// The page's address never changes while it is open, so there is nothing to subscribe to.
const noSubscribe = () => () => {};

/** This page's address, read after hydration (null on the server), for "carry on from your phone". */
export function usePageUrl() {
  return useSyncExternalStore(noSubscribe, () => window.location.href, () => null);
}

/**
 * Taking one or more photos in a row with the live camera (the front and
 * back of an ID, or a selfie). The camera opens on the first photo still
 * missing; each one is checked ("Use photo" or "Retake") before the next,
 * and the camera stays on between them, then closes by itself.
 */
export function useCameraCapture({
  shots,
  photos,
  onPhoto,
  facing,
}: {
  shots: Shot[];
  photos: Record<string, File | null>;
  onPhoto: (id: string, file: File) => void;
  facing: "environment" | "user";
}) {
  const camera = useCamera(facing);
  // The photo being taken; null while the camera is closed.
  const [current, setCurrent] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ file: File; tooSmall: boolean } | null>(null);
  const [shooting, setShooting] = useState(false);
  const draftUrl = useObjectUrl(draft?.file ?? null);
  // The camera view, scrolled to the top of the screen when it opens so the shutter is in reach.
  const viewRef = useRef<HTMLElement>(null);
  const isOpen = current !== null;
  useEffect(() => {
    if (isOpen) viewRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [isOpen]);

  // A screen that is kept and shown again starts with the camera closed (see useCamera).
  useEffect(
    () => () => {
      setCurrent(null);
      setDraft(null);
    },
    [],
  );

  const index = current ? shots.findIndex((s) => s.id === current) : -1;
  const shot = index >= 0 ? shots[index] : null;

  /** Opens the camera for one photo, or the first one still missing. */
  function open(id?: string) {
    setCurrent(id ?? shots.find((s) => !photos[s.id])?.id ?? shots[0].id);
    setDraft(null);
    if (camera.status !== "live" && camera.status !== "starting") void camera.start();
  }

  function close() {
    setCurrent(null);
    setDraft(null);
    camera.stop();
  }

  async function shoot() {
    if (!shot || shooting) return;
    setShooting(true);
    try {
      const taken = await camera.capture(shot.id);
      if (taken) setDraft(taken);
    } finally {
      setShooting(false);
    }
  }

  /** Keeps the photo and moves to the next one still missing, or closes the camera. */
  function use() {
    if (!shot || !draft) return;
    onPhoto(shot.id, draft.file);
    setDraft(null);
    const next = shots.slice(index + 1).find((s) => !photos[s.id]);
    if (next) setCurrent(next.id);
    else close();
  }

  return {
    camera,
    viewRef,
    open: isOpen,
    shot,
    /** "1 of 2" when there is more than one photo to take. */
    position: shots.length > 1 && index >= 0 ? `${index + 1} of ${shots.length}` : null,
    draft,
    draftUrl,
    shooting,
    openCamera: open,
    close,
    shoot,
    retake: () => setDraft(null),
    use,
  };
}
