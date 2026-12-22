/*
 * `pnpm lighthouse`: Lighthouse mobile audit (its default mobile profile: emulated mid-range Android, simulated
 * slow 4G) of the production build's pages, with Playwright's Chromium. Writes HTML and JSON reports to
 * apps/web/.lighthouse/ and fails when a category scores under MIN_SCORE. Run `pnpm --filter @tiguidou/web build`
 * first, or pass --build.
 */
import { spawn, spawnSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { chromium } from "@playwright/test";
import lighthouse from "lighthouse";

/** Audited pages and their report file names. */
const PAGES: ReadonlyMap<string, string> = new Map([
  ["/", "home"],
  ["/connexion", "connexion"],
]);
const MIN_SCORE = 0.9;
const port = 3101;
const cwd = fileURLToPath(new URL("..", import.meta.url));
const outDir = fileURLToPath(new URL("../.lighthouse/", import.meta.url));

if (
  process.argv.includes("--build") &&
  spawnSync("pnpm", ["run", "build"], { cwd, stdio: "inherit" }).status !== 0
) {
  process.exit(1);
}

const server = spawn("pnpm", ["exec", "next", "start", "--port", String(port)], {
  cwd,
  stdio: ["ignore", "ignore", "inherit"],
  detached: true,
  // A local installation: in-memory adapters, development secrets (packages/config).
  env: { ...process.env, APP_ENV: "local" },
});
const stopServer = () => {
  if (server.pid === undefined) return;
  try {
    process.kill(-server.pid);
  } catch {
    // Already stopped: the error that ended the run is the one to report.
  }
};

try {
  await waitFor(`http://localhost:${String(port)}/`);
  const debuggingPort = 9333;
  const browser = await chromium.launch({ args: [`--remote-debugging-port=${String(debuggingPort)}`] });
  await mkdir(outDir, { recursive: true });
  let failed = false;
  try {
    for (const [path, name] of PAGES) {
      const result = await lighthouse(`http://localhost:${String(port)}${path}`, {
        port: debuggingPort,
        output: ["html", "json"],
        locale: "fr",
      });
      if (result === undefined) throw new Error(`Lighthouse returned nothing for ${path}`);
      const [html, json] = result.report as [string, string];
      await writeFile(`${outDir}${name}.html`, html);
      await writeFile(`${outDir}${name}.json`, json);
      const scores = Object.values(result.lhr.categories).map((c) => [c.title, c.score ?? 0] as const);
      console.log(`\n${path}`);
      for (const [title, score] of scores) {
        const low = score < MIN_SCORE;
        failed ||= low;
        console.log(`  ${low ? "✗" : "✓"} ${title.padEnd(26)} ${String(Math.round(score * 100))}`);
      }
      const audits = result.lhr.audits;
      for (const id of [
        "first-contentful-paint",
        "largest-contentful-paint",
        "total-blocking-time",
        "cumulative-layout-shift",
      ]) {
        console.log(`    ${id.padEnd(26)} ${audits[id]?.displayValue ?? "?"}`);
      }
    }
  } finally {
    await browser.close();
  }
  console.log(`\nReports: ${outDir}`);
  process.exitCode = failed ? 1 : 0;
} finally {
  stopServer();
}

async function waitFor(url: string): Promise<void> {
  for (let i = 0; i < 60; i += 1) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`The server did not start: ${url}`);
}
