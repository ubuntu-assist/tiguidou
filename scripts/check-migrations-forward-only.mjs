#!/usr/bin/env node
// Migrations are forward-only (docs/03): compared with a base commit, a migration that existed there must be
// byte-for-byte unchanged, and the journal may only gain entries at its end. Usage: check-migrations-forward-only.mjs <base-sha>
import { execFileSync } from "node:child_process";

const DIR = "packages/db/migrations";
const base = process.argv[2] ?? "";
const git = (...args) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

function exists(ref) {
  try {
    git("cat-file", "-e", `${ref}^{commit}`);
    return true;
  } catch {
    return false;
  }
}

if (base === "" || /^0+$/.test(base) || !exists(base)) {
  console.log(`No base commit to compare with (${base || "none"}): forward-only check skipped.`);
  process.exit(0);
}

const problems = [];
const touched = git("diff", "--name-status", "--no-renames", base, "HEAD", "--", DIR)
  .split("\n")
  .filter(Boolean)
  .map((line) => line.split("\t"));
for (const [status, path] of touched) {
  if (path === `${DIR}/meta/_journal.json`) continue;
  if (status !== "A") problems.push(`${status} ${path}`);
}

const journal = (ref) => {
  try {
    return JSON.parse(git("show", `${ref}:${DIR}/meta/_journal.json`)).entries;
  } catch {
    return [];
  }
};
const before = journal(base);
const after = journal("HEAD");
before.forEach((entry, i) => {
  if (JSON.stringify(entry) !== JSON.stringify(after[i]))
    problems.push(`journal entry ${entry.tag} changed or removed`);
});

if (problems.length > 0) {
  console.error("Committed migrations were changed; add a new migration instead (pnpm db:generate):");
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}
console.log(
  `Migrations forward-only since ${base.slice(0, 12)}: ${String(after.length - before.length)} new.`,
);
