import { describe, expect, it } from "vitest";

import { purgeExpiredRecords } from "./purge-expired-records";

const NOW = new Date("2026-03-02T10:00:00Z");

function recordingDeps() {
  const calls: Record<string, Date> = {};
  return {
    calls,
    deps: {
      clock: { now: () => NOW },
      challenges: {
        deleteSettled: (instant: Date) => {
          calls["challenges"] = instant;
          return Promise.resolve(2);
        },
      },
      requests: {
        deleteUpTo: (instant: Date) => {
          calls["requests"] = instant;
          return Promise.resolve(3);
        },
      },
      sessions: {
        deleteExpired: (instant: Date) => {
          calls["sessions"] = instant;
          return Promise.resolve(1);
        },
      },
    },
  };
}

describe("purgeExpiredRecords", () => {
  it("deletes settled codes and expired sessions as of now", async () => {
    const { calls, deps } = recordingDeps();
    await purgeExpiredRecords(deps)();
    expect(calls["challenges"]).toEqual(NOW);
    expect(calls["sessions"]).toEqual(NOW);
  });

  it("deletes code requests once they leave the one-hour counting window", async () => {
    const { calls, deps } = recordingDeps();
    await purgeExpiredRecords(deps)();
    expect(calls["requests"]).toEqual(new Date("2026-03-02T09:00:00Z"));
  });

  it("reports how many records of each kind were deleted", async () => {
    const { deps } = recordingDeps();
    expect(await purgeExpiredRecords(deps)()).toEqual({
      ok: true,
      value: { challenges: 2, requests: 3, sessions: 1 },
    });
  });
});
