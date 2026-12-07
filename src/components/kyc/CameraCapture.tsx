"use client";

import { useCameraCapture, useObjectUrl, usePageUrl, type Shot } from "@/hooks/kyc/useCameraCapture";
import { cameraProblemText, needsAnotherDevice } from "@/lib/kyc/camera";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { AddressQr } from "@/components/wallet/AddressQr";

export type { Shot };

const primary =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-navy-900 px-6 text-[15px] font-semibold text-white transition-colors hover:bg-navy-700 disabled:opacity-60";
const secondary =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full border border-ink-900/20 px-6 text-[15px] font-semibold text-ink-900 transition-colors hover:border-ink-900";

/** "Scan to carry on from your phone", with this page's address as a QR code. */
function PhoneHandOff({ className }: { className?: string }) {
  const url = usePageUrl();
  if (!url) return null;
  return (
    <div className={cn("flex items-center gap-4 rounded-2xl border border-sand-200 bg-white p-4", className)}>
      <AddressQr value={url} label="QR code to open this step on your phone" className="size-24 shrink-0" />
      <div className="text-sm">
        <p className="font-semibold text-ink-900">Easier on your phone</p>
        <p className="mt-1 text-ink-500">Scan this with your phone&apos;s camera, sign in, and take the photos there. Your other answers are saved.</p>
      </div>
    </div>
  );
}

/** The shape to line the ID or the face up with, over the live picture. */
function Guide({ kind }: { kind: "card" | "face" }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <div
        className={cn(
          "border-2 border-white/90 shadow-[0_0_0_9999px_rgb(4_14_28/0.55)]",
          kind === "card" ? "aspect-[1.586] w-[86%] rounded-2xl" : "aspect-[3/4] w-[58%] rounded-[50%]",
        )}
      />
    </div>
  );
}

/** A photo already taken, with "Retake". */
function TakenPhoto({ shot, file, onRetake, error }: { shot: Shot; file: File; onRetake: () => void; error?: string }) {
  const url = useObjectUrl(file);
  return (
    <div>
      <div className="relative overflow-hidden rounded-2xl border border-sand-200 bg-sand-50">
        {url && (
          // A local photo; next/image can't optimise it.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt={`${shot.label}, as taken`} className="aspect-[4/3] w-full object-cover" />
        )}
        <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-success-700">
          <Icon name="check" className="size-3.5" strokeWidth={2.6} />
          {shot.label}
        </span>
      </div>
      <button
        type="button"
        onClick={onRetake}
        className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-navy-700 hover:text-navy-900"
      >
        <Icon name="camera" className="size-4" />
        Retake
      </button>
      {error && <p className="mt-1 text-[13px] font-medium text-danger-700">{error}</p>}
    </div>
  );
}

/** A photo still to take: the shape it needs, and its name. */
function MissingPhoto({ shot, guide, error }: { shot: Shot; guide: "card" | "face"; error?: string }) {
  return (
    <div>
      <div
        className={cn(
          "flex aspect-[4/3] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed bg-sand-50 px-4 text-center",
          error ? "border-danger-700/50" : "border-ink-900/20",
        )}
      >
        <span className={cn("border-2 border-ink-900/25", guide === "card" ? "aspect-[1.586] w-[45%] max-w-24 rounded-lg" : "aspect-[3/4] w-14 rounded-[50%]")} />
        <span className="text-[13px] font-medium text-ink-700 sm:text-sm">{shot.label}</span>
      </div>
      {error && <p className="mt-2 text-[13px] font-medium text-danger-700">{error}</p>}
    </div>
  );
}

/**
 * Photos for the identity check, taken with the camera, live in the page.
 * There is no file upload: a photo is always one taken just now. Each shot
 * is lined up with a guide (an ID card shape, or an oval for the face),
 * checked ("Use photo" or "Retake"), and the camera moves on to the next
 * one by itself. Without a camera, the screen offers to carry on from a phone.
 */
export function CameraCapture({
  label,
  shots,
  photos,
  onPhoto,
  facing,
  guide,
  errors = {},
}: {
  /** What the photos are, for screen readers ("Photos of your ID"). */
  label: string;
  shots: Shot[];
  photos: Record<string, File | null>;
  onPhoto: (id: string, file: File) => void;
  facing: "environment" | "user";
  guide: "card" | "face";
  errors?: Record<string, string | undefined>;
}) {
  const flow = useCameraCapture({ shots, photos, onPhoto, facing });
  const { videoRef, status, problem: cameraIssue, ready, onVideoReady, start } = flow.camera;
  const missing = shots.filter((s) => !photos[s.id]);
  const { viewRef } = flow;

  /* ---------------------------------------------------- the camera is open */
  if (flow.open && flow.shot) {
    const problem = status === "error" ? cameraIssue : null;
    return (
      // data-camera: the form hides its own button bar while the camera is open.
      <section ref={viewRef} aria-label={label} data-camera="open" className="scroll-mt-24 space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-[15px] font-semibold text-ink-900">{flow.shot.label}</h2>
          {flow.position && <p className="tabular text-[13px] text-ink-500">{flow.position}</p>}
        </div>

        {problem ? (
          <div role="alert" className="rounded-2xl border border-caution-700/20 bg-caution-50 p-5">
            <p className="flex items-center gap-2 text-[15px] font-semibold text-ink-900">
              <Icon name="camera" className="size-5 text-caution-700" />
              {cameraProblemText[problem].title}
            </p>
            <p className="mt-1.5 text-sm text-ink-700">{cameraProblemText[problem].body}</p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <button type="button" onClick={() => void start()} className={primary}>
                <Icon name="refresh" className="size-4" />
                Try again
              </button>
              <button type="button" onClick={flow.close} className={secondary}>
                Not now
              </button>
            </div>
            {/* On a computer without a camera: carry on from the phone. A phone has one, so it isn't offered there. */}
            {needsAnotherDevice(problem) && <PhoneHandOff className="mt-4 hidden lg:flex" />}
          </div>
        ) : (
          <>
            <div className={cn("relative overflow-hidden rounded-2xl bg-navy-950", guide === "card" ? "aspect-[4/3]" : "aspect-[3/4] sm:aspect-[4/3]")}>
              {/* Stays mounted while a photo is checked, so the camera doesn't restart. */}
              <video
                ref={videoRef}
                muted
                playsInline
                autoPlay
                onLoadedData={onVideoReady}
                aria-label="Camera"
                className={cn("size-full object-cover", facing === "user" && "-scale-x-100", flow.draft && "invisible")}
              />
              {flow.draft && flow.draftUrl ? (
                // The photo just taken, to check before it is used.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={flow.draftUrl} alt={`${flow.shot.label}, as taken`} className="absolute inset-0 size-full bg-navy-950 object-contain" />
              ) : (
                <>
                  <Guide kind={guide} />
                  <p className="absolute inset-x-4 bottom-4 text-center text-sm font-medium text-white [text-shadow:0_1px_2px_rgb(0_0_0/0.6)]">
                    {flow.shot.tip}
                  </p>
                  {!ready && (
                    <p role="status" className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-white">
                      <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      Opening the camera…
                    </p>
                  )}
                </>
              )}
            </div>

            {flow.draft ? (
              <div className="space-y-3">
                <p className="text-sm text-ink-700" role="status">
                  {flow.draft.tooSmall
                    ? "This camera's picture is small, so the writing may be hard to read. A phone camera works better."
                    : "Check that everything is sharp and easy to read, with no glare."}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={flow.retake} className={secondary}>
                    Retake
                  </button>
                  <button type="button" onClick={flow.use} className={primary}>
                    <Icon name="check" className="size-4" />
                    Use photo
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-[1fr_auto_1fr] items-center">
                <button type="button" onClick={flow.close} className="justify-self-start rounded-full px-3 py-3 text-sm font-semibold text-ink-700 hover:text-ink-900">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void flow.shoot()}
                  disabled={!ready || flow.shooting}
                  aria-label={`Take the photo: ${flow.shot.label}`}
                  className="flex size-[4.5rem] items-center justify-center rounded-full border-4 border-navy-900 bg-white transition-transform active:scale-95 disabled:opacity-50"
                >
                  <span className="size-[3.25rem] rounded-full bg-navy-900" />
                </button>
                <span />
              </div>
            )}
          </>
        )}
      </section>
    );
  }

  /* --------------------------------------------- the photos, camera closed */
  return (
    // data-photos: the form shows its own button once every photo is taken, so one main button shows at a time.
    <section aria-label={label} data-photos={missing.length > 0 ? "missing" : "done"} className="space-y-4">
      {/* Side by side even on a phone, so "Open the camera" stays in view. */}
      <div className={cn("grid gap-3", shots.length > 1 && "grid-cols-2")}>
        {shots.map((s) => {
          const file = photos[s.id];
          return file ? (
            <TakenPhoto key={s.id} shot={s} file={file} onRetake={() => flow.openCamera(s.id)} error={errors[s.id]} />
          ) : (
            <MissingPhoto key={s.id} shot={s} guide={guide} error={errors[s.id]} />
          );
        })}
      </div>
      {missing.length > 0 && (
        <button type="button" onClick={() => flow.openCamera()} className={cn(primary, "w-full")}>
          <Icon name="camera" className="size-5" />
          {missing.length === shots.length ? "Open the camera" : "Take the next photo"}
        </button>
      )}
      {/* A webcam is fine, but a phone camera reads an ID far better. */}
      {missing.length > 0 && <PhoneHandOff className="hidden lg:flex" />}
    </section>
  );
}
