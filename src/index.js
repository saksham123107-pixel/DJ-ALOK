// Entry point. Dependencies are checked before bot.js is loaded so a fresh
// checkout can start with a plain `node src/index.js`.
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

const missing = Object.keys(pkg.dependencies ?? {}).filter(
  (name) => !existsSync(join(root, "node_modules", name, "package.json"))
);

if (missing.length > 0) {
  console.log(`[setup] Missing dependencies: ${missing.join(", ")}`);
  console.log("[setup] Installing with npm...");
  try {
    execSync("npm install --omit=dev --no-audit --no-fund", {
      cwd: root,
      stdio: "inherit",
    });
  } catch {
    console.error(
      "[setup] npm install failed. Install Node.js 20+ and run `npm install` manually."
    );
    process.exit(1);
  }
}

await import("./bot.js");
