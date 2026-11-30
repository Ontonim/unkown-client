"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils/cn";
import { Icon } from "@/components/ui";
import { preparePhoto } from "./photo";

/**
 * One photo: take it with the camera or pick it from the gallery, see it,
 * and take it again. The photo is made smaller in the browser before it is
 * kept, so the upload is quick on mobile data.
 */
export function PhotoPicker({
  label,
  hint,
  camera,
  value,
  onChange,
  error,
}: {
  label: string;
  hint?: string;
  /** Which camera opens on a phone: the back one for an ID, the front one for a selfie. */
  camera: "environment" | "user";
  value: File | null;
  onChange: (file: File | null) => void;
  error?: string;
}) {
  const id = useId();
  const cameraInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  const [working, setWorking] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);

  // A local URL for the preview, released when the photo changes or the picker goes away.
  const preview = useMemo(() => (value ? URL.createObjectURL(value) : null), [value]);
  useEffect(() => {
    if (!preview) return;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  async function pick(file: File | undefined) {
    if (!file) return;
    setWorking(true);
    try {
      const { file: prepared, tooSmall } = await preparePhoto(file);
      setWarning(tooSmall ? "This photo is small, so the writing may be hard to read. Take it closer if you can." : null);
      onChange(prepared);
    } finally {
      setWorking(false);
    }
  }

  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;

  return (
    <div role="group" aria-labelledby={`${id}-label`} aria-describedby={describedBy}>
      <p id={`${id}-label`} className="text-[13px] font-medium text-ink-900">
        {label}
      </p>
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-ink-500">
          {hint}
        </p>
      )}

      <div
        className={cn(
          "mt-2 flex aspect-[3/2] items-center justify-center overflow-hidden rounded-2xl border bg-sand-50",
          error ? "border-danger-700/40" : "border-dashed border-ink-900/20",
        )}
      >
        {preview ? (
          // A local blob preview; next/image can't optimise it.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt={`${label}, as taken`} className="size-full object-contain" />
        ) : (
          <span className="flex flex-col items-center gap-2 text-sm text-ink-500">
            <Icon name={camera === "user" ? "user" : "document"} className="size-8" />
            {working ? "Preparing photo…" : "No photo yet"}
          </span>
        )}
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => cameraInput.current?.click()}
          disabled={working}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-pine-50 px-5 text-sm font-semibold text-pine-900 hover:bg-pine-100 disabled:opacity-70 lg:hidden"
        >
          <Icon name="camera" className="size-4" />
          {value ? "Take it again" : "Take a photo"}
        </button>
        <button
          type="button"
          onClick={() => galleryInput.current?.click()}
          disabled={working}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-ink-900/20 px-5 text-sm font-semibold text-ink-900 hover:border-ink-900 disabled:opacity-70"
        >
          <Icon name="plus" className="size-4" />
          <span className="lg:hidden">Choose from gallery</span>
          <span className="hidden lg:inline">{value ? "Choose another photo" : "Upload a photo"}</span>
        </button>
      </div>

      <input
        ref={cameraInput}
        type="file"
        accept="image/*"
        capture={camera}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          void pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <input
        ref={galleryInput}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          void pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {warning && !error && <p className="mt-2 text-[13px] text-caution-700">{warning}</p>}
      {error && (
        <p id={`${id}-error`} className="mt-2 text-[13px] font-medium text-danger-700">
          {error}
        </p>
      )}
    </div>
  );
}
