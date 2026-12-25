import type { Listing } from "@acme/catalog";
import { useLayoutEffect, useRef } from "react";
import { catalogPresets, colors, palette } from "./products";

// First swatch is the photographed finish. Paths use the 615 × 615 photo coordinates.
const variants = [
  catalogPresets[0].colors,
  [1, 8, 9],
  catalogPresets[2].colors,
  [2, 1, 0],
];
const size = 615;
const surfaces = [
  {
    // Sewn label
    path: "M217 341Q217 325 234 324L416 316Q433 315 435 332L437 369Q437 385 420 386L236 396Q218 396 218 379Z",
    midtone: 100,
    // Keep the stitching, holes and raised cream lettering.
    coverage: (r: number, g: number, b: number) =>
      Math.min((r - g - 22) / 38, (r - b - 40) / 55),
  },
  {
    // The openwork ornament is much less saturated than the needles and lights.
    path: "M277 66H341V111H370L383 154L509 163L480 282L485 325L507 395L390 416L374 451L318 501H295L234 450L225 414L104 394L132 282L104 164L234 152L245 111H277Z",
    midtone: 202,
    coverage: (r: number, _g: number, b: number) =>
      Math.min((b - 65) / 48, (112 - r + b) / 46),
  },
  {
    // Plant marker, including its stake
    path: "M138 229C138 170 178 125 228 122L418 111C479 107 519 152 515 216C512 275 479 317 428 321L378 325Q360 327 358 348L342 542L337 542L334 552L326 555L318 548L308 551L298 548L296 350Q296 332 282 332L237 334C177 336 138 293 138 229Z",
    midtone: 143,
    coverage: (r: number, g: number, b: number) =>
      Math.min((g - b - 16) / 23, (g - r + 21) / 12),
  },
  {
    // Spiral vase
    path: "M207 148Q204 140 220 138L239 137L242 142Q310 146 378 142L382 136Q415 135 410 147C392 205 392 235 442 295C484 349 492 367 492 425C492 475 464 506 445 554L426 575L398 584L353 590L305 592L253 590L213 583L192 574C163 533 124 473 125 428C125 365 149 331 181 291C226 237 222 204 207 148Z",
    midtone: 155,
    coverage: () => 1,
  },
];

const clamp = (v: number) => Math.max(0, Math.min(1, v));
// Keep a bounded set of overlays in memory, shared by the grid, dialog and cart.
const finishes = new Map<string, HTMLCanvasElement>();

function finish(image: HTMLImageElement, id: number, color: number) {
  const surface = surfaces[id],
    hex = palette[color];
  if (!surface || !hex || !variants[id]?.includes(color)) return;
  const key = `${id}-${color}`;
  const cached = finishes.get(key);
  if (cached) return cached;
  const layer = document.createElement("canvas");
  layer.width = layer.height = size;
  const ctx = layer.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  ctx.clip(new Path2D(surface.path));
  ctx.drawImage(image, 0, 0, size, size);
  const pixels = ctx.getImageData(0, 0, size, size);
  const data = pixels.data;
  const target = [1, 3, 5].map((start) =>
    Number.parseInt(hex.slice(start, start + 2), 16),
  );
  const metallic = color === 8 || color === 9;
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const r = data[i] ?? 0,
      g = data[i + 1] ?? 0,
      b = data[i + 2] ?? 0;
    const coverage = clamp(surface.coverage(r, g, b));
    data[i + 3] = coverage * (data[i + 3] ?? 0);
    if (!coverage) continue;
    // Transfer the original light and relief to the chosen plastic. Metallic
    // finishes retain stronger directional highlights along the bevels.
    const light = (0.27 * r + 0.63 * g + 0.1 * b) / surface.midtone;
    const shadow = Math.min(1, light) ** (metallic ? 1.6 : 1.15);
    const highlight = clamp((light - 1) * (metallic ? 3 : 1.28));
    for (let c = 0; c < 3; c++) {
      const channel = (target[c] ?? 0) * (color === 1 ? 0.92 : 1);
      data[i + c] =
        channel * shadow + (255 - channel) * highlight + (1 - c) * 6 * shadow;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  finishes.set(key, layer);
  return layer;
}

export function ProductPhoto({
  entry,
  id,
  color,
  thumbnail = false,
}: {
  entry: Listing;
  id: number;
  color: number;
  thumbnail?: boolean;
}) {
  const photo = useRef<HTMLImageElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);
  const showFinish = !entry.photo && variants[id]?.[0] !== color;
  useLayoutEffect(() => {
    const source = photo.current;
    const canvas = overlay.current;
    if (!source || !canvas) return;
    const draw = () => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.clearRect(0, 0, size, size);
      const layer = finish(source, id, color);
      if (layer) ctx.drawImage(layer, 0, 0);
    };
    if (source.complete && source.naturalWidth) draw();
    else source.addEventListener("load", draw);
    return () => source.removeEventListener("load", draw);
  }, [id, color]);
  return (
    <span className={thumbnail ? "product-photo thumb" : "product-photo"}>
      <img
        key={id}
        ref={photo}
        src={entry.photo ? `/api/catalog/${entry.photo}` : `/${id}.webp`}
        alt={thumbnail ? "" : `${entry.name} · ${colors[color]}`}
        loading="lazy"
      />
      {showFinish && (
        <canvas
          key={id}
          ref={overlay}
          width={size}
          height={size}
          aria-hidden="true"
          tabIndex={-1}
        />
      )}
    </span>
  );
}
