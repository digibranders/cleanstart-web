// Shared apps/web components reference /images/* from apps/web/public, so the careers
// app serves the same folder. Copied (not symlinked) so Vercel's build output holds real files.
import { cpSync, existsSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

const source = fileURLToPath(new URL("../../web/public/images", import.meta.url));
const target = fileURLToPath(new URL("../public/images", import.meta.url));

if (!existsSync(source)) {
  throw new Error(`sync-web-images: source folder not found: ${source}`);
}
rmSync(target, { recursive: true, force: true });
cpSync(source, target, { recursive: true });
