"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { captureFrame, cameraProblem, isTooSmall, type CameraProblem } from "@/lib/kyc/camera";

export type CameraStatus = "off" | "starting" | "live" | "error";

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

  const release = useCallback(() => {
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
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1080 } },
      });
      release();
      streamRef.current = stream;
      setStatus("live");
    } catch (error) {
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

  // Leaving the screen turns the camera off.
  useEffect(() => release, [release]);

  /** The frame on screen now, as a JPEG, and whether it is too small to read. */
  const capture = useCallback(async (name: string) => {
    const video = videoRef.current;
    if (!video) return null;
    const file = await captureFrame(video, name);
    return file ? { file, tooSmall: isTooSmall(video.videoWidth, video.videoHeight) } : null;
  }, []);

  return { videoRef, status, problem, ready, onVideoReady: () => setReady(true), start, stop, capture };
}
