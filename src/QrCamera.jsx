import React, { useEffect, useRef, useState } from "react";
import { startQrCamera } from "./qr-camera.js";

export default function QrCamera({
  onCode,
  enabled = true,
  className,
  inputFallback = "enter the QR code below",
}) {
  const video = useRef(null);
  const callback = useRef(onCode);
  callback.current = onCode;
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(true);

  useEffect(() => {
    if (!enabled) return;
    setError("");
    setStarting(true);
    return startQrCamera(video.current, {
      onCode: (value) => callback.current(value),
      onError: (message) => {
        setError(message);
        setStarting(false);
      },
      onReady: () => setStarting(false),
    });
  }, [enabled, attempt]);

  return (
    <div>
      <div className={className} hidden={Boolean(error)}>
        <video
          ref={video}
          autoPlay
          muted
          playsInline
          aria-label="QR camera preview"
        />
      </div>
      {enabled && starting && (
        <p role="status">Starting camera… Allow access if your browser asks.</p>
      )}
      {enabled && error && (
        <div>
          <p role="alert">
            {error.replaceAll("enter the QR code below", inputFallback)}
          </p>
          <button
            type="button"
            className="button"
            onClick={() => setAttempt((value) => value + 1)}
          >
            Retry camera
          </button>
        </div>
      )}
    </div>
  );
}
