import { afterEach, describe, expect, it, vi } from "vitest";
import worker, { type WorkerEnv } from "../src/worker";
import { CATALOG_KEY } from "../src/features/catalog/refresh";

function createEnv(fetch: WorkerEnv["ASSETS"]["fetch"] = async () => {
  return new Response("asset", {
    headers: { "Content-Type": "text/plain" },
  });
}, catalogValue: string | null = null): WorkerEnv {
  return {
    ASSETS: { fetch },
    MODEL_CATALOG: {
      get: vi.fn(async (key) =>
        key === CATALOG_KEY ? catalogValue : null,
      ),
      put: vi.fn(async () => {}),
    },
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("static asset Worker", () => {
  it("serves static assets with security headers", async () => {
    const assetFetch = vi.fn(createEnv().ASSETS.fetch);
    const response = await worker.fetch(
      new Request("https://example.test/"),
      createEnv(assetFetch),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Security-Policy")).toContain(
      "default-src 'self'",
    );
    expect(response.headers.get("Content-Type")).toBe("text/plain");
    expect(await response.text()).toBe("asset");
    expect(assetFetch).toHaveBeenCalledOnce();
  });

  it("rejects credential-bearing headers and query parameters before asset handling", async () => {
    const assetFetch = vi.fn(createEnv().ASSETS.fetch);
    const secret = "must-not-be-forwarded";

    const requests = [
      new Request("https://example.test/", {
        headers: { "x-api-key": secret },
      }),
      new Request("https://example.test/", {
        headers: { authorization: `Bearer ${secret}` },
      }),
      new Request(`https://example.test/?api_key=${secret}`),
      new Request(`https://example.test/?key=${secret}`),
    ];
    const responses = await Promise.all(
      requests.map((request) => worker.fetch(request, createEnv(assetFetch))),
    );

    expect(responses.map((response) => response.status)).toEqual([
      400, 400, 400, 400,
    ]);
    for (const response of responses) {
      expect(await response.text()).not.toContain(secret);
    }
    expect(assetFetch).not.toHaveBeenCalled();
  });

  it("rejects non-read methods without forwarding their body", async () => {
    const assetFetch = vi.fn(createEnv().ASSETS.fetch);
    const response = await worker.fetch(
      new Request("https://example.test/api/battle", {
        method: "POST",
        body: "provider request body",
      }),
      createEnv(assetFetch),
    );

    expect(response.status).toBe(405);
    expect(response.headers.get("Allow")).toBe("GET, HEAD");
    expect(await response.text()).not.toContain("provider request body");
    expect(assetFetch).not.toHaveBeenCalled();
  });

  it("does not expose API routes or fall back to the SPA for them", async () => {
    const assetFetch = vi.fn(createEnv().ASSETS.fetch);
    const response = await worker.fetch(
      new Request("https://example.test/api/provider"),
      createEnv(assetFetch),
    );

    expect(response.status).toBe(404);
    expect(await response.text()).toBe("Not Found");
    expect(assetFetch).not.toHaveBeenCalled();
  });

  it("serves the validated public catalog snapshot from its KV binding", async () => {
    const assetFetch = vi.fn(createEnv().ASSETS.fetch);
    const catalogValue = JSON.stringify({
      version: 1,
      updatedAt: "2026-12-09T12:00:00.000Z",
      source: {
        name: "OpenRouter Models API",
        url: "https://openrouter.ai/api/v1/models",
        checkedAt: "2026-12-09T12:00:00.000Z",
      },
      models: [
        {
          id: "openai/gpt-example",
          name: "OpenAI: GPT Example",
          provider: "OpenAI",
          description: "",
          isOpenWeight: false,
          huggingFaceId: null,
          artificialAnalysis: null,
          contextTokens: 128000,
          inputUsdPerMillion: 2,
          outputUsdPerMillion: 10,
          officialUrl: "https://platform.openai.com/docs/models",
          weightsUrl: null,
          listingUrl: "https://openrouter.ai/models/openai/gpt-example",
        },
      ],
    });
    const env = createEnv(assetFetch, catalogValue);
    const response = await worker.fetch(
      new Request("https://example.test/api/catalog"),
      env,
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("application/json");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(response.headers.get("Content-Security-Policy")).toContain(
      "default-src 'self'",
    );
    expect(await response.json()).toMatchObject({
      version: 1,
      models: [{ id: "openai/gpt-example" }],
    });
    expect(assetFetch).not.toHaveBeenCalled();
  });

  it("rejects malformed or credential-bearing catalog requests", async () => {
    const env = createEnv();
    const secret = "must-not-be-forwarded";
    const response = await worker.fetch(
      new Request(`https://example.test/api/catalog?api_key=${secret}`),
      env,
    );

    expect(response.status).toBe(400);
    expect(await response.text()).not.toContain(secret);
    expect(env.MODEL_CATALOG.get).not.toHaveBeenCalled();
  });

  it("initializes a missing catalog from the fixed public source", async () => {
    const env = createEnv();
    const fetcher = vi.fn<typeof fetch>(async () =>
      Response.json({
        data: [
          {
            id: "openai/gpt-example",
            name: "OpenAI: GPT Example",
            is_open_weight: false,
            architecture: {
              input_modalities: ["text"],
              output_modalities: ["text"],
            },
            pricing: { prompt: "0.000002", completion: "0.00001" },
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetcher);

    const response = await worker.fetch(
      new Request("https://example.test/api/catalog"),
      env,
    );

    expect(response.status).toBe(200);
    expect(fetcher).toHaveBeenCalledOnce();
    expect(env.MODEL_CATALOG.put).toHaveBeenCalledOnce();
  });

  it("refreshes a legacy catalog snapshot to add benchmark metadata", async () => {
    const legacySnapshot = JSON.stringify({
      version: 1,
      updatedAt: "2026-12-01T12:00:00.000Z",
      source: {
        name: "OpenRouter Models API",
        url: "https://openrouter.ai/api/v1/models",
        checkedAt: "2026-12-01T12:00:00.000Z",
      },
      models: [
        {
          id: "openai/gpt-example",
          name: "OpenAI: GPT Example",
          provider: "OpenAI",
          description: "",
          isOpenWeight: false,
          huggingFaceId: null,
          contextTokens: 128000,
          inputUsdPerMillion: 2,
          outputUsdPerMillion: 10,
          officialUrl: "https://platform.openai.com/docs/models",
          weightsUrl: null,
          listingUrl: "https://openrouter.ai/models/openai/gpt-example",
        },
      ],
    });
    const env = createEnv(undefined, legacySnapshot);
    const fetcher = vi.fn<typeof fetch>(async () =>
      Response.json({
        data: [
          {
            id: "openai/gpt-example",
            name: "OpenAI: GPT Example",
            is_open_weight: false,
            architecture: {
              input_modalities: ["text"],
              output_modalities: ["text"],
            },
            pricing: { prompt: "0.000002", completion: "0.00001" },
            benchmarks: {
              artificial_analysis: {
                intelligence_index: 42,
                coding_index: null,
              },
            },
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetcher);

    const response = await worker.fetch(
      new Request("https://example.test/api/catalog"),
      env,
    );

    expect(response.status).toBe(200);
    expect(fetcher).toHaveBeenCalledOnce();
    expect(env.MODEL_CATALOG.put).toHaveBeenCalledOnce();
    expect(await response.json()).toMatchObject({
      models: [
        {
          artificialAnalysis: { intelligenceIndex: 42, codingIndex: null },
        },
      ],
    });
  });

  it("returns a generic secured error when static asset handling fails", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const env = createEnv(async () => {
      throw new Error("internal asset details");
    });
    const response = await worker.fetch(
      new Request("https://example.test/"),
      env,
    );

    expect(response.status).toBe(500);
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
    const body = await response.text();

    expect(body).toBe("Internal Server Error");
    expect(body).not.toContain("internal asset details");
    expect(error).toHaveBeenCalledOnce();
  });
});
