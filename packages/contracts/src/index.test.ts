import { describe, expect, it } from "vitest";

import { createAudioMlClient } from "./index";

describe("createAudioMlClient", () => {
  it("calls audio-ml with the generated types", async () => {
    const requested: string[] = [];
    const audioMl = createAudioMlClient({
      baseUrl: "http://audio-ml.test",
      fetch: (request: Request) => {
        requested.push(`${request.method} ${request.url}`);
        return Promise.resolve(Response.json({ status: "ok", service: "audio-ml" }));
      },
    });

    const { data, error } = await audioMl.GET("/health");

    expect(error).toBeUndefined();
    expect(data?.service).toBe("audio-ml");
    expect(requested).toEqual(["GET http://audio-ml.test/health"]);
  });
});
