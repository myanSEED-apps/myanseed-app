import jsQR from "jsqr";

export function cameraErrorMessage(error) {
  switch (error?.name) {
    case "NotAllowedError":
    case "SecurityError":
      return "Camera access is blocked. Allow camera access in your browser’s site settings, then retry.";
    case "NotFoundError":
      return "No camera was found. Connect a camera, then retry.";
    case "NotReadableError":
      return "The camera could not start. Close other apps using it, then retry.";
    case "OverconstrainedError":
      return "This camera does not support the requested settings. Try another camera.";
    default:
      return "Could not start the camera. Retry or enter the QR code below.";
  }
}

// Return cleanup immediately: permission may resolve after the screen is closed.
export function startQrCamera(video, { onCode, onError, onReady }) {
  let stopped = false;
  let stream;
  let timer;
  function stop() {
    stopped = true;
    clearTimeout(timer);
    stream?.getTracks().forEach((track) => track.stop());
    if (stream && video.srcObject === stream) video.srcObject = null;
  }
  function fail(message) {
    if (stopped) return;
    stop();
    onError(message);
  }
  async function start() {
    if (!window.isSecureContext) {
      fail(
        "Camera access requires HTTPS. Open the secure app address, or use localhost on the computer hosting the app.",
      );
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      fail(
        "This browser cannot access a camera. Open the app in a browser with camera support, or enter the QR code below.",
      );
      return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: "environment" } },
      });
      if (stopped) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      video.srcObject = stream;
      await video.play();
      if (stopped) return;
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) throw new Error("Canvas unavailable");
      stream
        .getVideoTracks()
        .forEach((track) =>
          track.addEventListener(
            "ended",
            () => fail("The camera disconnected. Reconnect it, then retry."),
            { once: true },
          ),
        );
      onReady?.();
      async function scan() {
        if (stopped) return;
        let delay = 150;
        try {
          if (video.readyState >= 2 && video.videoWidth && video.videoHeight) {
            const scale = Math.min(
              1,
              640 / Math.max(video.videoWidth, video.videoHeight),
            );
            canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
            canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
            context.drawImage(video, 0, 0, canvas.width, canvas.height);
            const pixels = context.getImageData(
              0,
              0,
              canvas.width,
              canvas.height,
            );
            const code = jsQR(pixels.data, pixels.width, pixels.height);
            if (code?.data) {
              await onCode(code.data);
              delay = 1500;
            }
          }
        } catch {
          fail(
            "Could not read the camera image. Retry or enter the QR code below.",
          );
          return;
        }
        if (!stopped) timer = setTimeout(scan, delay);
      }
      timer = setTimeout(scan, 150);
    } catch (error) {
      fail(cameraErrorMessage(error));
    }
  }
  start();
  return stop;
}
