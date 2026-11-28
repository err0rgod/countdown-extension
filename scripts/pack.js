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
const isWindows = process.platform === "win32";
if (isWindows) {
  const files = include.map(p => `"${join(root, p)}"`).join(",");
  execSync(
    `powershell -NoProfile -Command "Compress-Archive -Path ${files} -DestinationPath '${outPath}' -Force"`,
    { stdio: "inherit" }
  );
} else {
  execSync(`cd "${root}" && zip -r "${outPath}" ${include.join(" ")}`, { stdio: "inherit" });
}

console.log(`Packed ${zipName}`);
