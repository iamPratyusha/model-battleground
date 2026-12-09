import { describe, expect, it, vi } from "vitest";
import { requestModelResponse } from "../src/features/battle/openrouter-client";
import type { CatalogModel } from "../src/features/catalog/types";

const model: CatalogModel = {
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
};

function streamResponse(events: unknown[], finalEvent = "data: [DONE]\n\n") {
  const body = [
    ": OPENROUTER PROCESSING\n\n",
    ...events.map((event) => `data: ${JSON.stringify(event)}\n\n`),
    finalEvent,
  ].join("");
  const bytes = new TextEncoder().encode(body);
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (let offset = 0; offset < bytes.length; offset += 7) {
        controller.enqueue(bytes.slice(offset, offset + 7));
      }
      controller.close();
    },
  });
  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream" },
  });
}

describe("OpenRouter browser client", () => {
  it("streams a bounded response directly to OpenRouter without browser credentials", async () => {
    const fetcher = vi.fn<typeof fetch>(async () =>
      streamResponse([
        { choices: [{ delta: { content: "An" } }] },
        { choices: [{ delta: { content: "swer" } }] },
        {
          choices: [],
          usage: { prompt_tokens: 100, completion_tokens: 50 },
        },
      ]),
    );
    const controller = new AbortController();
    const deltas: string[] = [];

    const result = await requestModelResponse(
      model,
      "test-api-key",
      "Compare these models.",
      controller.signal,
      fetcher,
      (delta) => deltas.push(delta),
    );

    const [, options] = fetcher.mock.calls[0];
    expect(fetcher.mock.calls[0][0]).toBe(
      "https://openrouter.ai/api/v1/chat/completions",
    );
    expect(options).toMatchObject({
      method: "POST",
      credentials: "omit",
      redirect: "error",
      referrerPolicy: "no-referrer",
      mode: "cors",
    });
    expect(new Headers(options?.headers).get("Authorization")).toBe(
      "Bearer test-api-key",
    );
    expect(JSON.parse(String(options?.body))).toMatchObject({
      model: model.id,
      max_completion_tokens: 512,
      stream: true,
      stream_options: { include_usage: true },
      messages: [{ role: "user", content: "Compare these models." }],
    });
    expect(deltas).toEqual(["An", "swer"]);
    expect(result).toEqual({
      content: "Answer",
      promptTokens: 100,
      completionTokens: 50,
      estimatedCostUsd: 0.0007,
    });
  });

  it("does not expose provider error bodies or send invalid inputs", async () => {
    const fetcher = vi.fn<typeof fetch>(async () =>
      new Response("sensitive provider details", { status: 401 }),
    );

    await expect(
      requestModelResponse(
        model,
        "test-api-key",
        "Prompt",
        new AbortController().signal,
        fetcher,
      ),
    ).rejects.toThrow("OpenRouter rejected");
    expect(fetcher).toHaveBeenCalledOnce();

    await expect(
      requestModelResponse(
        model,
        "test-api-key",
        " ",
        new AbortController().signal,
        fetcher,
      ),
    ).rejects.toThrow("invalid");
    expect(fetcher).toHaveBeenCalledOnce();
  });

  it("handles absent usage data without inventing token or cost values", async () => {
    const fetcher = vi.fn<typeof fetch>(async () =>
      streamResponse([
        {
          choices: [
            {
              delta: {
                content: [{ type: "text", text: "OK" }],
              },
            },
          ],
        },
      ]),
    );

    await expect(
      requestModelResponse(
        model,
        "test-api-key",
        "Prompt",
        new AbortController().signal,
        fetcher,
      ),
    ).resolves.toMatchObject({
      content: "OK",
      promptTokens: null,
      completionTokens: null,
      estimatedCostUsd: null,
    });
  });

  it("rejects malformed or oversized streams without exposing their bodies", async () => {
    const malformedFetcher = vi.fn<typeof fetch>(async () =>
      new Response("data: private-provider-detail\n\n", {
        headers: { "Content-Type": "text/event-stream" },
      }),
    );
    await expect(
      requestModelResponse(
        model,
        "test-api-key",
        "Prompt",
        new AbortController().signal,
        malformedFetcher,
      ),
    ).rejects.toThrow("invalid stream");

    const oversizedBody = new ReadableStream<Uint8Array>({
      start(stream) {
        stream.enqueue(new TextEncoder().encode("x".repeat(1_000_001)));
        stream.close();
      },
    });
    const oversizedFetcher = vi.fn<typeof fetch>(async () =>
      new Response(oversizedBody, {
        headers: { "Content-Type": "text/event-stream" },
      }),
    );
    await expect(
      requestModelResponse(
        model,
        "test-api-key",
        "Prompt",
        new AbortController().signal,
        oversizedFetcher,
      ),
    ).rejects.toThrow("size limit");
  });

  it("does not report a truncated stream as a completed response", async () => {
    const fetcher = vi.fn<typeof fetch>(async () =>
      streamResponse([{ choices: [{ delta: { content: "Partial answer" } }] }], ""),
    );

    await expect(
      requestModelResponse(
        model,
        "test-api-key",
        "Prompt",
        new AbortController().signal,
        fetcher,
      ),
    ).rejects.toThrow("ended the response before completion");
  });
});
