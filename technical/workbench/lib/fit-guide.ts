// Match the workbench upload limit and the dimensions accepted by its queue.
const MAX_BYTES = 8 * 1024 * 1024;
const MAX_PIXELS = 40_000_000;

function checkCanvas(width: number, height: number) {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) ||
      width < 512 || (width > 768 && !(width === 896 && height === 512)) || height < 512 || height > 1024 ||
      width % 64 || height % 64 || width * height > 524_288) {
    throw new Error("Choose a supported output format for the composition guide.");
  }
}

// Match the digitization canvas in generation_engine.py, including half-pixels.
function roundEven(value: number) {
  const floor = Math.floor(value);
  return value - floor === 0.5 && floor % 2 === 0 ? floor : Math.round(value);
}

export function guideRect(sw: number, sh: number, width: number, height: number) {
  checkCanvas(width, height);
  if (!Number.isSafeInteger(sw) || !Number.isSafeInteger(sh) ||
      sw <= 0 || sh <= 0 || sw * sh > MAX_PIXELS) {
    throw new Error("Choose a guide with valid dimensions and no more than 40 million pixels.");
  }
  const scale = Math.min(width / sw, height / sh);
  const w = Math.min(width, Math.max(1, roundEven(sw * scale)));
  const h = Math.min(height, Math.max(1, roundEven(sh * scale)));
  return { x: Math.floor((width - w) / 2), y: Math.floor((height - h) / 2), width: w, height: h };
}

function checkDataUrl(url: string, output = false) {
  const header = /^data:image\/(?:png|jpeg|webp);base64,/.exec(url)?.[0];
  const failure = output ? "Could not export the guide as a PNG under 8 MB."
    : "Choose a PNG, JPEG, or WebP guide of 8 MB or less.";
  if (!header || (output && header !== "data:image/png;base64,")) throw new Error(failure);
  const length = url.length - header.length;
  const padding = url.endsWith("==") ? 2 : url.endsWith("=") ? 1 : 0;
  if (!length || length % 4 || length / 4 * 3 - padding > MAX_BYTES ||
      /[^A-Za-z0-9+/]/.test(url.slice(header.length, url.length - padding))) {
    throw new Error(failure);
  }
}

/** Always pass the original guide, including when changing output format. */
export async function fitGuide(dataUrl: string, width: number, height: number): Promise<string> {
  checkCanvas(width, height);
  checkDataUrl(dataUrl);
  const image = new Image();
  // Use the browser's EXIF-oriented natural dimensions and pixels together.
  image.style.imageOrientation = "from-image";
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("This composition guide could not be opened."));
    image.src = dataUrl;
  });
  const rect = guideRect(image.naturalWidth, image.naturalHeight, width, height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser could not prepare the composition guide.");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, rect.x, rect.y, rect.width, rect.height);
  const result = canvas.toDataURL("image/png");
  checkDataUrl(result, true);
  return result;
}
