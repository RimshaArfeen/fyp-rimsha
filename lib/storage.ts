// lib/storage.ts  (server only)
// Private file storage: Vercel Blob when configured, otherwise ./uploads (never ./public).
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { get, put } from "@vercel/blob";

const useBlob = () => !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

function inside(root: string, key: string) {
  const base = path.join(process.cwd(), root);
  const full = path.resolve(base, key);
  if (!full.startsWith(base + path.sep)) throw new Error("Bad file path");
  return full;
}

export async function saveFile(key: string, file: File): Promise<string> {
  if (useBlob()) {
    const blob = await put(`submissions/${key}`, file, { access: "private" });
    return `blob:${blob.pathname}`;
  }
  const full = inside("uploads", key);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, Buffer.from(await file.arrayBuffer()));
  return `local:${key}`;
}

export async function openFile(ref: string): Promise<BodyInit | null> {
  try {
    if (ref.startsWith("blob:")) {
      const result = await get(ref.slice(5), { access: "private" });
      return result?.statusCode === 200 ? result.stream : null;
    }
    // "/uploads/..." are files saved by the old code under ./public
    const full = ref.startsWith("local:")
      ? inside("uploads", ref.slice(6))
      : inside("public", ref.replace(/^\//, ""));
    return new Uint8Array(await readFile(full));
  } catch (e) {
    console.error("openFile failed:", e);
    return null;
  }
}
