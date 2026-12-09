import { afterEach, describe, expect, it, vi } from "vitest";
import worker, { type WorkerEnv } from "../src/worker";

function createEnv(fetch: WorkerEnv["ASSETS"]["fetch"] = async () => {
  return new Response("asset", {
    headers: { "Content-Type": "text/plain" },
  });
}): WorkerEnv {
  return { ASSETS: { fetch } };
}

afterEach(() => {
  vi.restoreAllMocks();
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
