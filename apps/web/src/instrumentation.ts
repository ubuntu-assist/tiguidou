/**
 * Runs once when the server starts: an invalid configuration stops the process (packages/config, docs/10). Next
 * only logs an error thrown here and keeps serving, so the hook exits explicitly.
 */
export async function register(): Promise<void> {
  if (process.env["NEXT_RUNTIME"] !== "nodejs") return;
  const { config } = await import("./server/services");
  try {
    config();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
