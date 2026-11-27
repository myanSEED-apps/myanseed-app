import jsQR from "jsqr";

export async function readQrImage(file) {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    throw new Error("Choose a PNG, JPG, or WebP image.");
  }
  if (file.size > 10 * 1024 * 1024)
    throw new Error("Choose an image smaller than 10 MB.");

  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise((resolve, reject) => {
      const picture = new Image();
      picture.onload = () => resolve(picture);
      picture.onerror = () =>
        reject(new Error("Could not open this image. Choose another file."));
      picture.src = url;
    });
    if (!image.naturalWidth || !image.naturalHeight)
      throw new Error("This image is empty. Choose another file.");
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context)
      throw new Error("Could not read this image. Try another browser.");
    // Bound large phone photos, while preserving detail in downloaded QR cards.
    const scale = Math.min(
      1,
      1600 / Math.max(image.naturalWidth, image.naturalHeight),
    );
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(pixels.data, pixels.width, pixels.height);
    if (!code?.data)
      throw new Error("No QR found. Choose a clearer image of your login QR.");
    return code.data;
  } finally {
    URL.revokeObjectURL(url);
  }
}
