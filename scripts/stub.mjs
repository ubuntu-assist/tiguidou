// Placeholder for a command listed in CLAUDE.md §4 that is not implemented yet.
// By default it exits 0 and says loudly that nothing ran. With FAIL_ON_STUB=1 (set in CI for steps whose
// commands must be real, e.g. the bdd step from Prompt 0.3 on) it exits 1, so an empty step can't stay green.
const [command, arrivesWith] = process.argv.slice(2);
const message = `"${command}" is not implemented yet: nothing was run. Arrives with: ${arrivesWith}.`;

if (process.env["FAIL_ON_STUB"] === "1") {
  console.error(`[stub] ERROR: ${message} FAIL_ON_STUB=1 requires a real implementation.`);
  process.exit(1);
}
console.log(`[stub] ${message}`);
