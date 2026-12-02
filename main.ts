// Loomwords hand-in: copies this repository's game/ and screenshots/
// into the output directory and writes dossier.json with the vendored
// make.fun dossier library. Run it locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Outside the grader MAKEFUN_OUTPUT_DIR stands in for /output; on the
// grader /output is the writable mount, so it is never removed itself —
// only the entries inside it are cleared before the fresh copy lands.
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The gate's own caps for a game bounty: the dossier text cap shapes the
// bytes; the rest refuse an entry the scorer would refuse anyway.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Remove every entry inside a directory, leaving the directory itself. */
function clearEntriesInside(dir) {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

/** Walk a tree and set plain files 0644 and directories 0755, so the
 *  grader can read everything the second time it runs. */
function fixPermissions(root) {
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const path = join(root, entry.name);
    if (entry.isDirectory()) {
      chmodSync(path, 0o755);
      fixPermissions(path);
    } else if (entry.isFile()) {
      chmodSync(path, 0o644);
    }
  }
}

mkdirSync(outDir, { recursive: true });
clearEntriesInside(outDir);
if (!existsSync(join(repoRoot, "game", "index.html"))) {
  console.error("main.ts: game/index.html is missing — nothing to hand in.");
  process.exit(1);
}
cpSync(join(repoRoot, "game"), join(outDir, "game"), { recursive: true });
if (existsSync(join(repoRoot, "screenshots"))) {
  cpSync(join(repoRoot, "screenshots"), join(outDir, "screenshots"), { recursive: true });
}
fixPermissions(outDir);

try {
  const dossierPath = join(outDir, "dossier.json");
  writeFileSync(dossierPath, buildDossier(outDir, caps));
  chmodSync(dossierPath, 0o644);
  const size = statSync(dossierPath).size;
  console.log(`main.ts: wrote ${dossierPath} (${size.toLocaleString("en-US")} bytes)`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
