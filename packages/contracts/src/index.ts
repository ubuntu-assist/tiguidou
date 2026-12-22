/*
 * Typed client for services/audio-ml. The schema types in ./generated are produced by `pnpm contracts:gen` from the
 * service's OpenAPI schema (ADR-0007): never edit them by hand. TypeScript calls Python only through this package.
 */
import createClient, { type ClientOptions } from "openapi-fetch";

import type { components, paths } from "./generated/schema";

export type { components, paths };
export type AudioMlSchemas = components["schemas"];

export type AudioMlClient = ReturnType<typeof createClient<paths>>;

/**
 *   const audioMl = createAudioMlClient({ baseUrl: process.env.AUDIO_ML_URL });
 *   const { data, error } = await audioMl.GET("/health");
 */
export function createAudioMlClient(options: ClientOptions & { baseUrl: string }): AudioMlClient {
  return createClient<paths>(options);
}
