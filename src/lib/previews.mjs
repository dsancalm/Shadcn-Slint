import { existsSync, openSync, readSync, closeSync } from "node:fs";
import path from "node:path";

const DIR = path.join(process.cwd(), "public", "previews");

/** Logical size of a rendered preview (PNGs are rendered at 2x), or null. */
export function previewSize(name) {
  const file = path.join(DIR, `${name}-dark.png`);
  if (!existsSync(file)) return null;
  const fd = openSync(file, "r");
  const buf = Buffer.alloc(24);
  readSync(fd, buf, 0, 24, 0);
  closeSync(fd);
  return { width: buf.readUInt32BE(16) / 2, height: buf.readUInt32BE(20) / 2 };
}
