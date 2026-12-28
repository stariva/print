import { z } from "zod";

export const B2B_ARTWORK_MAX_SIZE = 20 * 1024 * 1024;

export const B2B_ARTWORK_EXTENSIONS = [
  "pdf",
  "png",
  "jpg",
  "jpeg",
  "webp",
  "svg",
  "stl",
  "step",
  "stp",
  "3mf",
  "obj",
] as const;

export const B2B_ARTWORK_ACCEPT = B2B_ARTWORK_EXTENSIONS.map(
  (extension) => `.${extension}`,
).join(",");

const extensions = new Set<string>(B2B_ARTWORK_EXTENSIONS);

export function b2bArtworkExtension(fileName: string) {
  const extension = fileName.split(".").at(-1)?.toLowerCase() ?? "";
  return extensions.has(extension) ? extension : null;
}

export function isB2BArtworkFile(file: { name: string; size: number }) {
  return (
    file.size > 0 &&
    file.size <= B2B_ARTWORK_MAX_SIZE &&
    file.name.length <= 240 &&
    b2bArtworkExtension(file.name) !== null
  );
}

export const b2bArtworkFileSchema = z.file().refine(
  (file) =>
    isB2BArtworkFile({
      name: "name" in file && typeof file.name === "string" ? file.name : "",
      size: file.size,
    }),
  {
    message:
      "Загрузите PDF, изображение или 3D-модель размером до 20 МБ " +
      "(pdf, png, jpg, webp, svg, stl, step, 3mf, obj)",
  },
);
