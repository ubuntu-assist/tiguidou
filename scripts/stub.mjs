// Placeholder for a command listed in CLAUDE.md §4 that is not implemented yet.
// It exits 0 so the pipeline stays green, and says loudly that nothing ran.
const [command, arrivesWith] = process.argv.slice(2);
console.log(`[stub] "${command}" is not implemented yet: nothing was run. Arrives with: ${arrivesWith}.`);
