"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { captureFrame, cameraProblem, cameraRequests, isTooSmall, type CameraProblem } from "@/lib/kyc/camera";

export type CameraStatus = "off" | "starting" | "live" | "error";

/** Opens the camera, asking for less each time it refuses. A "no" from the investor is final: asking again won't help. */
async function openCamera(facing: "environment" | "user"): Promise<MediaStream> {
  let refused: unknown;
  for (const request of cameraRequests(facing)) {
    try {
      return await navigator.mediaDevices.getUserMedia(request);
    } catch (error) {
      refused = error;
      if (cameraProblem(error) === "denied") break;
    }
  }
  throw refused;
}

/**
 * The device camera, live in a <video>: open it, take the current frame as a
 * photo, close it. The back camera for an ID, the front one for a selfie.
 * The camera is always closed when the screen goes away, so its light goes off.
 */
export function useCamera(facing: "environment" | "user") {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [status, setStatus] = useState<CameraStatus>("off");
  const [problem, setProblem] = useState<CameraProblem | null>(null);
  // True once the video shows frames: the shutter waits for it.
  const [ready, setReady] = useState(false);
  // Counts openings, so a camera that answers after the screen closed is turned off instead of left on.
  const attempt = useRef(0);

  const release = useCallback(() => {
    attempt.current += 1;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const stop = useCallback(() => {
    release();
    setReady(false);
    setStatus("off");
  }, [release]);

  const start = useCallback(async () => {
    setProblem(null);
    setReady(false);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setProblem("unsupported");
      setStatus("error");
      return;
    }
    setStatus("starting");
    // Let go of the last stream first: many phones can't open a second one while it runs.
    release();
    const mine = attempt.current;
    try {
      const stream = await openCamera(facing);
      if (mine !== attempt.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      // Unplugged, or taken over by another app (a phone call): say so instead of showing a frozen picture.
      stream.getVideoTracks()[0]?.addEventListener("ended", () => {
        if (streamRef.current !== stream) return;
        release();
        setReady(false);
        setProblem("in_use");
        setStatus("error");
      });
      setStatus("live");
    } catch (error) {
      if (mine !== attempt.current) return;
      setProblem(cameraProblem(error));
      setStatus("error");
    }
  }, [facing, release]);

  // The <video> mounts with the live view: give it the stream once both are there.
  useEffect(() => {
    const video = videoRef.current;
    if (status !== "live" || !video || !streamRef.current || video.srcObject === streamRef.current) return;
    video.srcObject = streamRef.current;
    void video.play().catch(() => {
      // Autoplay of a muted, inline video is allowed; if a browser still refuses, the frame stays dark.
    });
  }, [status]);

  // Leaving the screen turns the camera off. Next.js can keep the screen and show it again later, so its state resets too.
  useEffect(() => stop, [stop]);

  /** The frame on screen now, as a JPEG, and whether it is too small to read. */
  const capture = useCallback(async (name: string) => {
    const video = videoRef.current;
    if (!video) return null;
    const file = await captureFrame(video, name);
    return file ? { file, tooSmall: isTooSmall(video.videoWidth, video.videoHeight) } : null;
  }, []);

  return { videoRef, status, problem, ready, onVideoReady: () => setReady(true), start, stop, capture };
}
