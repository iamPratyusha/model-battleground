import { describe, expect, it } from "vitest";
import {
  isCatalogSnapshot,
  normalizeOpenRouterCatalog,
} from "../src/features/catalog/normalize";

const updatedAt = "2026-12-09T12:00:00.000Z";

function model(overrides: Record<string, unknown> = {}) {
  return {
    id: "openai/gpt-example",
    name: "OpenAI: GPT Example",
    description: "Model description",
    is_open_weight: false,
    hugging_face_id: null,
    context_length: 128000,
    architecture: {
      input_modalities: ["text"],
      output_modalities: ["text"],
    },
    pricing: { prompt: "0.000002", completion: "0.00001" },
    benchmarks: {
      artificial_analysis: {
        intelligence_index: 42,
        coding_index: 37.5,
      },
    },
    ...overrides,
  };
}

describe("OpenRouter catalog normalization", () => {
  it("normalizes model metadata, pricing, and official links", () => {
    const snapshot = normalizeOpenRouterCatalog(
      { data: [model()] },
      updatedAt,
    );

    expect(snapshot.models[0]).toMatchObject({
      id: "openai/gpt-example",
      provider: "OpenAI",
      isOpenWeight: false,
      contextTokens: 128000,
      inputUsdPerMillion: 2,
      outputUsdPerMillion: 10,
      artificialAnalysis: {
        intelligenceIndex: 42,
        codingIndex: 37.5,
      },
      officialUrl: "https://platform.openai.com/docs/models",
      listingUrl: "https://openrouter.ai/models/openai/gpt-example",
    });
    expect(snapshot.updatedAt).toBe(updatedAt);
    expect(isCatalogSnapshot(snapshot)).toBe(true);
  });

  it("builds a Hugging Face model link only from a validated repository id", () => {
    const snapshot = normalizeOpenRouterCatalog(
      {
        data: [
          model({
            id: "qwen/model-one",
            is_open_weight: true,
            hugging_face_id: "Qwen/Model-One",
          }),
        ],
      },
      updatedAt,
    );

    expect(snapshot.models[0].weightsUrl).toBe(
      "https://huggingface.co/Qwen/Model-One",
    );
    expect(snapshot.models[0].officialUrl).toBe("https://qwenlm.github.io/");
  });

  it("skips malformed records and rejects a response with no usable models", () => {
    const snapshot = normalizeOpenRouterCatalog(
      {
        data: [
          model({ id: "javascript:alert(1)" }),
          model({
            architecture: {
              input_modalities: ["image"],
              output_modalities: ["text"],
            },
          }),
          model(),
        ],
      },
      updatedAt,
    );

    expect(snapshot.models).toHaveLength(1);
    expect(() =>
      normalizeOpenRouterCatalog({ data: [model({ id: "bad" })] }, updatedAt),
    ).toThrow("no usable text models");
    expect(isCatalogSnapshot({ ...snapshot, models: [{ ...snapshot.models[0], contextTokens: "many" }] })).toBe(false);
  });

  it("rejects an invalid upstream response shape", () => {
    expect(() => normalizeOpenRouterCatalog([], updatedAt)).toThrow(
      "invalid model catalog",
    );
  });

  it("omits unavailable or invalid benchmark scores without inventing values", () => {
    const snapshot = normalizeOpenRouterCatalog(
      {
        data: [
          model({ benchmarks: { artificial_analysis: { coding_index: null } } }),
          model({
            id: "anthropic/claude-example",
            benchmarks: {
              artificial_analysis: {
                intelligence_index: "not-a-score",
                coding_index: -1,
              },
            },
          }),
        ],
      },
      updatedAt,
    );

    expect(snapshot.models[0].artificialAnalysis).toBeNull();
    expect(snapshot.models[1].artificialAnalysis).toBeNull();
    expect(isCatalogSnapshot(snapshot)).toBe(true);
  });

  it("rejects cached snapshots containing untrusted links or invalid numbers", () => {
    const snapshot = normalizeOpenRouterCatalog(
      { data: [model()] },
      updatedAt,
    );

    expect(isCatalogSnapshot({ ...snapshot, models: [] })).toBe(false);
    expect(
      isCatalogSnapshot({
        ...snapshot,
        models: [
          {
            ...snapshot.models[0],
            listingUrl: "javascript:alert(1)",
          },
        ],
      }),
    ).toBe(false);
    expect(
      isCatalogSnapshot({
        ...snapshot,
        models: [
          {
            ...snapshot.models[0],
            artificialAnalysis: {
              intelligenceIndex: Number.POSITIVE_INFINITY,
              codingIndex: null,
            },
          },
        ],
      }),
    ).toBe(false);
    expect(
      isCatalogSnapshot({
        ...snapshot,
        models: [
          {
            ...snapshot.models[0],
            inputUsdPerMillion: Number.POSITIVE_INFINITY,
          },
        ],
      }),
    ).toBe(false);
  });
});
