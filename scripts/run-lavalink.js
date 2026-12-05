import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import os from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const lavalinkDir = join(root, "lavalink");
const jar = join(lavalinkDir, "Lavalink.jar");

if (!existsSync(jar)) {
  console.error(`[lavalink] Missing ${jar}`);
  console.error("[lavalink] Download it from https://github.com/lavalink-devs/Lavalink/releases");
  process.exit(1);
}

// Tuned for audio latency: a fixed 1 GB initial heap avoids resize pauses,
// G1 with Lavalink's recommended flags keeps GC pauses short, and pre-touching
// the heap removes page faults while tracks are playing.
const JVM_FLAGS = [
  "-Xms1G",
  "-Xmx2G",
  "-XX:+UseG1GC",
  "-XX:G1HeapRegionSize=4M",
  "-XX:+UnlockExperimentalVMOptions",
  "-XX:+ParallelRefProcEnabled",
  "-XX:MaxInlineLevel=15",
  "-XX:+AlwaysPreTouch",
];

console.log("[lavalink] Starting Lavalink (Ctrl+C to stop)...");

const child = spawn("java", [...JVM_FLAGS, "-jar", "Lavalink.jar"], {
  cwd: lavalinkDir,
  stdio: "inherit",
});

// Keep the audio thread ahead of background work on a busy desktop.
try {
  os.setPriority(child.pid, os.constants.priority.PRIORITY_ABOVE_NORMAL);
} catch {
  // Priority is a nice-to-have; playback works fine without it.
}

child.on("error", (error) => {
  console.error("[lavalink] Could not start Java. Is Java 17+ installed and on PATH?");
  console.error(error.message);
  process.exit(1);
});

child.on("exit", (code) => process.exit(code ?? 0));

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}
