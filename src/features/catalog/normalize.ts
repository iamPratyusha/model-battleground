import type { CatalogModel, CatalogSnapshot } from "./types";

const MODEL_SOURCE_URL = "https://openrouter.ai/api/v1/models";
const MODEL_LISTING_BASE_URL = "https://openrouter.ai/models";
const HUGGING_FACE_BASE_URL = "https://huggingface.co";
const MAX_MODELS = 1000;
const MAX_DESCRIPTION_LENGTH = 600;
const TRUSTED_LINK_HOSTS = new Set([
  "ai.google.dev",
  "api-docs.deepseek.com",
  "docs.anthropic.com",
  "docs.mistral.ai",
  "docs.z.ai",
  "huggingface.co",
  "llama.com",
  "openai.com",
  "openrouter.ai",
  "platform.openai.com",
  "qwenlm.github.io",
  "www.llama.com",
]);

const OFFICIAL_PROVIDER_URLS: Readonly<Record<string, string>> = {
  anthropic: "https://docs.anthropic.com/en/docs/about-claude/models",
  deepseek: "https://api-docs.deepseek.com/quick_start/pricing",
  google: "https://ai.google.dev/gemini-api/docs/models",
  "meta-llama": "https://www.llama.com/",
  mistralai: "https://docs.mistral.ai/getting-started/models/",
  openai: "https://platform.openai.com/docs/models",
  qwen: "https://qwenlm.github.io/",
  "z-ai": "https://docs.z.ai/guides/llm/glm-4.7",
};

const PROVIDER_LABELS: Readonly<Record<string, string>> = {
  anthropic: "Anthropic",
  deepseek: "DeepSeek",
  google: "Google",
  "meta-llama": "Meta",
  mistralai: "Mistral",
  openai: "OpenAI",
  qwen: "Qwen",
  "z-ai": "Z.ai",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTrustedHttpsUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;

  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.username === "" &&
      url.password === "" &&
      url.port === "" &&
      TRUSTED_LINK_HOSTS.has(url.hostname)
    );
  } catch {
    return false;
  }
}

function parseNonNegativeNumber(value: unknown): number | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  if (value === "") return null;

  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function parseModel(value: unknown): CatalogModel | null {
  if (!isRecord(value)) return null;

  const id = value.id;
  const name = value.name;
  const architecture = value.architecture;
  const pricing = value.pricing;
  if (
    typeof id !== "string" ||
    !/^[A-Za-z0-9._-]+\/[A-Za-z0-9._:-]+$/.test(id) ||
    typeof name !== "string" ||
    !isRecord(architecture) ||
    !Array.isArray(architecture.input_modalities) ||
    !Array.isArray(architecture.output_modalities) ||
    !architecture.input_modalities.includes("text") ||
    !architecture.output_modalities.includes("text") ||
    !isRecord(pricing) ||
    typeof value.is_open_weight !== "boolean"
  ) {
    return null;
  }

  const providerId = id.split("/", 1)[0].toLowerCase();
  const provider =
    PROVIDER_LABELS[providerId] ??
    providerId
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
  const rawHuggingFaceId = value.hugging_face_id;
  const huggingFaceId =
    typeof rawHuggingFaceId === "string" &&
    /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/.test(rawHuggingFaceId)
      ? rawHuggingFaceId
      : null;
  const benchmarks = isRecord(value.benchmarks) ? value.benchmarks : null;
  const artificialAnalysis =
    benchmarks && isRecord(benchmarks.artificial_analysis)
      ? benchmarks.artificial_analysis
      : null;
  const intelligenceIndex = artificialAnalysis
    ? parseNonNegativeNumber(artificialAnalysis.intelligence_index)
    : null;
  const codingIndex = artificialAnalysis
    ? parseNonNegativeNumber(artificialAnalysis.coding_index)
    : null;
  const contextTokens = parseNonNegativeNumber(value.context_length);
  const inputPrice = parseNonNegativeNumber(pricing.prompt);
  const outputPrice = parseNonNegativeNumber(pricing.completion);
  const inputUsdPerMillion = inputPrice === null ? null : inputPrice * 1_000_000;
  const outputUsdPerMillion =
    outputPrice === null ? null : outputPrice * 1_000_000;

  return {
    id,
    name: name.slice(0, 180),
    provider,
    description:
      typeof value.description === "string"
        ? value.description.slice(0, MAX_DESCRIPTION_LENGTH)
        : "",
    isOpenWeight: value.is_open_weight,
    huggingFaceId,
    artificialAnalysis:
      intelligenceIndex !== null || codingIndex !== null
        ? { intelligenceIndex, codingIndex }
        : null,
    contextTokens: contextTokens && contextTokens > 0 ? contextTokens : null,
    inputUsdPerMillion:
      inputUsdPerMillion !== null && Number.isFinite(inputUsdPerMillion)
        ? inputUsdPerMillion
        : null,
    outputUsdPerMillion:
      outputUsdPerMillion !== null && Number.isFinite(outputUsdPerMillion)
        ? outputUsdPerMillion
        : null,
    officialUrl: OFFICIAL_PROVIDER_URLS[providerId] ?? null,
    weightsUrl: huggingFaceId
      ? `${HUGGING_FACE_BASE_URL}/${huggingFaceId
          .split("/")
          .map(encodeURIComponent)
          .join("/")}`
      : null,
    listingUrl: `${MODEL_LISTING_BASE_URL}/${id
      .split("/")
      .map(encodeURIComponent)
      .join("/")}`,
  };
}

export function normalizeOpenRouterCatalog(
  payload: unknown,
  updatedAt: string,
): CatalogSnapshot {
  if (!isRecord(payload) || !Array.isArray(payload.data)) {
    throw new Error("OpenRouter returned an invalid model catalog.");
  }

  const models = payload.data
    .slice(0, MAX_MODELS)
    .map(parseModel)
    .filter((model): model is CatalogModel => model !== null);

  if (models.length === 0) {
    throw new Error("OpenRouter returned no usable text models.");
  }

  return {
    version: 1,
    updatedAt,
    source: {
      name: "OpenRouter Models API",
      url: MODEL_SOURCE_URL,
      checkedAt: updatedAt,
    },
    models,
  };
}

export function isCatalogSnapshot(value: unknown): value is CatalogSnapshot {
  if (
    !isRecord(value) ||
    value.version !== 1 ||
    typeof value.updatedAt !== "string" ||
    !Number.isFinite(Date.parse(value.updatedAt)) ||
    !isRecord(value.source) ||
    typeof value.source.name !== "string" ||
    !isTrustedHttpsUrl(value.source.url) ||
    typeof value.source.checkedAt !== "string" ||
    !Number.isFinite(Date.parse(value.source.checkedAt)) ||
    !Array.isArray(value.models) ||
    value.models.length === 0
  ) {
    return false;
  }

  return value.models.every(
    (model) =>
      isRecord(model) &&
      typeof model.id === "string" &&
      typeof model.name === "string" &&
      typeof model.provider === "string" &&
      typeof model.description === "string" &&
      typeof model.isOpenWeight === "boolean" &&
      (typeof model.huggingFaceId === "string" ||
        model.huggingFaceId === null) &&
      (model.artificialAnalysis === undefined ||
        model.artificialAnalysis === null ||
        (isRecord(model.artificialAnalysis) &&
          ((typeof model.artificialAnalysis.intelligenceIndex === "number" &&
            Number.isFinite(model.artificialAnalysis.intelligenceIndex) &&
            model.artificialAnalysis.intelligenceIndex >= 0) ||
            model.artificialAnalysis.intelligenceIndex === null) &&
          ((typeof model.artificialAnalysis.codingIndex === "number" &&
            Number.isFinite(model.artificialAnalysis.codingIndex) &&
            model.artificialAnalysis.codingIndex >= 0) ||
            model.artificialAnalysis.codingIndex === null))) &&
      ((typeof model.contextTokens === "number" &&
        Number.isFinite(model.contextTokens) &&
        model.contextTokens > 0) ||
        model.contextTokens === null) &&
      ((typeof model.inputUsdPerMillion === "number" &&
        Number.isFinite(model.inputUsdPerMillion) &&
        model.inputUsdPerMillion >= 0) ||
        model.inputUsdPerMillion === null) &&
      ((typeof model.outputUsdPerMillion === "number" &&
        Number.isFinite(model.outputUsdPerMillion) &&
        model.outputUsdPerMillion >= 0) ||
        model.outputUsdPerMillion === null) &&
      (isTrustedHttpsUrl(model.officialUrl) || model.officialUrl === null) &&
      (isTrustedHttpsUrl(model.weightsUrl) || model.weightsUrl === null) &&
      isTrustedHttpsUrl(model.listingUrl),
  );
}
