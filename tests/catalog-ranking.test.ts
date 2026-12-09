import { describe, expect, it } from "vitest";
import { sortModels } from "../src/features/catalog/ModelCatalog";
import type { CatalogModel } from "../src/features/catalog/types";

function model(
  id: string,
  intelligenceIndex: number | null,
  codingIndex: number | null,
): CatalogModel {
  return {
    id,
    name: id,
    provider: "Test",
    description: "",
    isOpenWeight: false,
    huggingFaceId: null,
    artificialAnalysis: { intelligenceIndex, codingIndex },
    contextTokens: null,
    inputUsdPerMillion: null,
    outputUsdPerMillion: null,
    officialUrl: null,
    weightsUrl: null,
    listingUrl: `https://openrouter.ai/models/${id}`,
  };
}

describe("catalog benchmark rankings", () => {
  const models = [
    model("vendor/a", 20, 80),
    model("vendor/b", 90, 10),
    model("vendor/c", null, null),
  ];

  it("ranks Artificial Analysis indices independently, with missing scores last", () => {
    expect(sortModels(models, "intelligence").map(({ id }) => id)).toEqual([
      "vendor/b",
      "vendor/a",
      "vendor/c",
    ]);
    expect(sortModels(models, "coding").map(({ id }) => id)).toEqual([
      "vendor/a",
      "vendor/b",
      "vendor/c",
    ]);
  });
});
