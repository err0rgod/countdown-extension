/**
 * Package the extension into a ZIP for Chrome Web Store upload.
 * Excludes tests, scripts, node_modules, git metadata.
 *
 * Run: node scripts/pack.js
 * Output: dist/countdown-extension-<version>.zip
 */

const { execSync } = require("node:child_process");
const { mkdirSync, readFileSync, existsSync } = require("node:fs");
const { join } = require("node:path");

const root = join(__dirname, "..");
const { version, name } = require(join(root, "package.json"));

const outDir = join(root, "dist");
mkdirSync(outDir, { recursive: true });

const zipName = `${name}-${version}.zip`;
const outPath = join(outDir, zipName);

// Files/dirs to include (relative to root). Keep this in sync with manifest.json.
const include = [
  "manifest.json",
  "background.js",
  "newtab.html",
  "newtab.css",
  "newtab.js",
  "settings.html",
  "settings.css",
  "settings.js",
  "lib/",
  "icons/",
];

// Use PowerShell Compress-Archive on Windows, zip elsewhere.
// Stage files in a temp dir so paths are relative inside the zip.
const isWindows = process.platform === "win32";
const stage = join(root, "dist", ".stage");
mkdirSync(stage, { recursive: true });
if (isWindows) {
  execSync(`powershell -NoProfile -Command "Remove-Item -Recurse -Force '${stage}' -ErrorAction SilentlyContinue; New-Item -ItemType Directory -Path '${stage}' | Out-Null"`, { stdio: "inherit" });
  for (const p of include) {
    execSync(`powershell -NoProfile -Command "Copy-Item -Recurse -Force '${join(root, p)}' '${stage}'"`, { stdio: "inherit" });
  }
  execSync(`powershell -NoProfile -Command "Compress-Archive -Path '${stage}\\\\*' -DestinationPath '${outPath}' -Force"`, { stdio: "inherit" });
  execSync(`powershell -NoProfile -Command "Remove-Item -Recurse -Force '${stage}'"`, { stdio: "inherit" });
} else {
  execSync(`cd "${root}" && zip -r "${outPath}" ${include.join(" ")}`, { stdio: "inherit" });
}

console.log(`Packed ${zipName}`);
