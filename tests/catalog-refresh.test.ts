import { describe, expect, it, vi } from "vitest";
import {
  CATALOG_KEY,
  readCatalog,
  refreshCatalog,
  type CatalogStore,
} from "../src/features/catalog/refresh";

const sourcePayload = {
  data: [
    {
      id: "openai/gpt-example",
      name: "OpenAI: GPT Example",
      description: "",
      is_open_weight: false,
      hugging_face_id: null,
      context_length: 128000,
      architecture: {
        input_modalities: ["text"],
        output_modalities: ["text"],
      },
      pricing: { prompt: "0.000002", completion: "0.00001" },
    },
  ],
};

function createStore(initialValue: string | null = null) {
  let value = initialValue;
  const store: CatalogStore = {
    get: vi.fn(async () => value),
    put: vi.fn(async (_key, nextValue) => {
      value = nextValue;
    }),
  };
  return { store, readValue: () => value };
}

describe("catalog refresh", () => {
  it("writes a validated snapshot after a successful source response", async () => {
    const { store, readValue } = createStore();
    const fetcher = vi.fn(async () => Response.json(sourcePayload));
    const updatedAt = new Date("2026-12-09T12:00:00.000Z");

    const snapshot = await refreshCatalog(
      store,
      fetcher as typeof fetch,
      updatedAt,
    );

    expect(fetcher).toHaveBeenCalledWith(
      new URL("https://openrouter.ai/api/v1/models"),
      expect.objectContaining({
        method: "GET",
        credentials: "omit",
        redirect: "manual",
      }),
    );
    expect(store.put).toHaveBeenCalledOnce();
    expect(store.put).toHaveBeenCalledWith(
      CATALOG_KEY,
      JSON.stringify(snapshot),
    );
    expect(JSON.parse(readValue() ?? "null")).toMatchObject({
      version: 1,
      updatedAt: updatedAt.toISOString(),
    });
  });

  it("keeps the previous snapshot when the source response fails", async () => {
    const { store } = createStore("previous snapshot");
    const fetcher = vi.fn(async () => new Response(null, { status: 503 }));

    await expect(
      refreshCatalog(store, fetcher as typeof fetch),
    ).rejects.toThrow("HTTP 503");
    expect(store.put).not.toHaveBeenCalled();
  });

  it("does not follow a redirect from the fixed catalog source", async () => {
    const { store } = createStore("previous snapshot");
    const fetcher = vi.fn(
      async () =>
        new Response(null, {
          status: 302,
          headers: { Location: "https://example.test/other-data" },
        }),
    );

    await expect(
      refreshCatalog(store, fetcher as typeof fetch),
    ).rejects.toThrow("HTTP 302");
    expect(fetcher).toHaveBeenCalledOnce();
    expect(store.put).not.toHaveBeenCalled();
  });

  it("rejects malformed source JSON without replacing stored data", async () => {
    const { store } = createStore("previous snapshot");
    const fetcher = vi.fn(
      async () =>
        new Response("{", {
          headers: { "Content-Type": "application/json" },
        }),
    );

    await expect(
      refreshCatalog(store, fetcher as typeof fetch),
    ).rejects.toThrow("invalid JSON");
    expect(store.put).not.toHaveBeenCalled();
  });

  it("returns null for an uninitialized store and rejects corrupt snapshots", async () => {
    const empty = createStore();
    await expect(readCatalog(empty.store)).resolves.toBeNull();

    const corrupt = createStore('{"version":1,"models":[]}');
    await expect(readCatalog(corrupt.store)).rejects.toThrow(
      "failed validation",
    );
  });
});
