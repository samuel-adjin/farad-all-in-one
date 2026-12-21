// Copies the MediaPipe runtime into public/ so it is served from this site
// (photos are analysed on-device; nothing is fetched from a third-party CDN).
import { cpSync, existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";

const pkgDir = join("node_modules", "@mediapipe", "tasks-vision");
if (!existsSync(pkgDir)) process.exit(0);

const { version } = JSON.parse(readFileSync(join(pkgDir, "package.json"), "utf8"));
const target = join("public", "mediapipe");
rmSync(target, { recursive: true, force: true });
for (const file of ["vision_wasm_internal.js", "vision_wasm_internal.wasm"]) {
  cpSync(join(pkgDir, "wasm", file), join(target, version, "wasm", file));
}
console.log(`MediaPipe ${version} runtime copied to public/mediapipe/${version}/wasm`);
