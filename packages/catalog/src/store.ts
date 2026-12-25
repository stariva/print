import { randomUUID } from "node:crypto";
import {
  link,
  mkdir,
  readdir,
  readFile,
  unlink,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { defaults } from "./defaults";
import { type Catalog, type Listing, listing } from "./index";

export async function readCatalog(root: string) {
  const files = await readdir(path.join(root, "catalog")).catch((error) => {
    if (error.code === "ENOENT") return [];
    throw error;
  });
  const version = files.reduce(
    (max, file) => Math.max(max, Number(/^v(\d+)\.json$/.exec(file)?.[1] ?? 0)),
    0,
  );
  const entries = version
    ? listing
        .array()
        .parse(
          JSON.parse(
            await readFile(
              path.join(root, "catalog", `v${version}.json`),
              "utf8",
            ),
          ),
        )
    : structuredClone(defaults);
  return { version, entries };
}

export async function publishedCatalog(root: string): Promise<Catalog> {
  const { version, entries } = await readCatalog(root);
  return {
    version,
    entries: entries.map((entry) => (entry.published ? entry : null)),
  };
}

export async function saveListing(
  root: string,
  version: number,
  id: number | null,
  entry: Listing,
  photo?: Uint8Array,
) {
  const current = await readCatalog(root);
  if (current.version !== version || (id !== null && !current.entries[id]))
    return false;
  const index = id ?? current.entries.length;
  const filename = photo ? randomUUID() : current.entries[index]?.photo;
  if (entry.published && index >= defaults.length && !filename)
    throw new Error("Missing product image");
  current.entries[index] = listing.parse({ ...entry, photo: filename });
  const dir = path.join(root, "catalog");
  await mkdir(dir, { recursive: true });
  const draft = path.join(dir, `.draft-${randomUUID()}`);
  await writeFile(draft, JSON.stringify(current.entries), {
    flag: "wx",
    mode: 0o600,
  });
  try {
    if (photo)
      await writeFile(path.join(dir, `${filename}.webp`), photo, {
        flag: "wx",
      });
    // Never expose a partial revision or replace another editor's changes.
    await link(draft, path.join(dir, `v${version + 1}.json`));
    return true;
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "EEXIST")
      return false;
    throw error;
  } finally {
    await unlink(draft);
  }
}

export async function photoResponse(root: string, id: string, admin = false) {
  if (!z.uuidv4().safeParse(id).success)
    return new Response(null, { status: 404 });
  const { entries } = await readCatalog(root);
  if (
    !entries.some((entry) => entry.photo === id && (admin || entry.published))
  )
    return new Response(null, { status: 404 });
  const file = await readFile(path.join(root, "catalog", `${id}.webp`));
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, no-cache",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
