import type { CatalogModel } from "../catalog/types";

const CHAT_COMPLETIONS_URL =
  "https://openrouter.ai/api/v1/chat/completions";
const MAX_PROMPT_LENGTH = 4000;
const MAX_API_KEY_LENGTH = 512;
const MAX_OUTPUT_TOKENS = 512;
const MAX_RESPONSE_BYTES = 1_000_000;

export interface ModelResponse {
  content: string;
  promptTokens: number | null;
  completionTokens: number | null;
  estimatedCostUsd: number | null;
}

type StreamDeltaHandler = (delta: string) => void;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function tokenCount(value: unknown): number | null {
  return typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0
    ? value
    : null;
}

function responseText(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (!Array.isArray(value)) return null;

  const text = value
    .filter(
      (part): part is Record<string, unknown> =>
        isRecord(part) && typeof part.text === "string",
    )
    .map((part) => part.text)
    .join("");

  return text.length > 0 ? text : null;
}

function estimateCost(
  model: CatalogModel,
  promptTokens: number | null,
  completionTokens: number | null,
): number | null {
  if (
    promptTokens === null ||
    completionTokens === null ||
    model.inputUsdPerMillion === null ||
    model.outputUsdPerMillion === null
  ) {
    return null;
  }

  const estimate =
    (promptTokens * model.inputUsdPerMillion +
      completionTokens * model.outputUsdPerMillion) /
    1_000_000;

  return Number.isFinite(estimate) ? estimate : null;
}

function errorForStatus(status: number): string {
  switch (status) {
    case 400:
      return "The request was not accepted for this model.";
    case 401:
    case 403:
      return "OpenRouter rejected the API key or its model permissions.";
    case 402:
      return "The OpenRouter account needs more credits.";
    case 429:
      return "OpenRouter rate-limited this request. Try again shortly.";
    default:
      return status >= 500
        ? "The model provider is temporarily unavailable."
        : "The model request failed.";
  }
}

async function readChatStream(
  response: Response,
  onDelta: StreamDeltaHandler,
): Promise<ModelResponse> {
  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error("The model provider returned an unreadable stream.");
  }

  const decoder = new TextDecoder();
  let buffer = "";
  let eventData: string[] = [];
  let content = "";
  let promptTokens: number | null = null;
  let completionTokens: number | null = null;
  let totalBytes = 0;
  let streamFinished = false;

  function processEvent(data: string) {
    if (data === "[DONE]") {
      streamFinished = true;
      return;
    }

    let payload: unknown;
    try {
      payload = JSON.parse(data) as unknown;
    } catch {
      throw new Error("The model provider returned an invalid stream.");
    }

    if (!isRecord(payload)) return;
    if (isRecord(payload.error)) {
      throw new Error("The model provider ended the stream with an error.");
    }

    if (isRecord(payload.usage)) {
      promptTokens = tokenCount(payload.usage.prompt_tokens);
      completionTokens = tokenCount(payload.usage.completion_tokens);
    }

    if (!Array.isArray(payload.choices)) return;
    const choice = payload.choices[0];
    if (!isRecord(choice) || !isRecord(choice.delta)) return;

    const delta = responseText(choice.delta.content);
    if (delta === null || delta.length === 0) return;

    content += delta;
    onDelta(delta);
  }

  function dispatchEvent() {
    if (eventData.length === 0) return;
    const data = eventData.join("\n");
    eventData = [];
    processEvent(data);
  }

  function processLine(line: string) {
    if (line.length === 0) {
      dispatchEvent();
      return;
    }
    if (line.startsWith(":")) return;

    const separator = line.indexOf(":");
    const field = separator < 0 ? line : line.slice(0, separator);
    if (field !== "data") return;
    const value = separator < 0 ? "" : line.slice(separator + 1).replace(/^ /, "");
    eventData.push(value);
  }

  try {
    while (!streamFinished) {
      const { done, value } = await reader.read();
      if (done) break;

      totalBytes += value.byteLength;
      if (totalBytes > MAX_RESPONSE_BYTES) {
        await reader.cancel();
        throw new Error("The model provider response exceeded the size limit.");
      }

      buffer += decoder.decode(value, { stream: true });
      while (true) {
        const lineEnd = buffer.indexOf("\n");
        if (lineEnd < 0) break;
        const line = buffer.slice(0, lineEnd).replace(/\r$/, "");
        buffer = buffer.slice(lineEnd + 1);
        processLine(line);
        if (streamFinished) break;
      }
    }

    if (streamFinished) {
      await reader.cancel();
    } else {
      buffer += decoder.decode();
      if (buffer.length > 0) processLine(buffer.replace(/\r$/, ""));
      dispatchEvent();
    }
  } finally {
    reader.releaseLock();
  }

  if (!streamFinished) {
    throw new Error("The model provider ended the response before completion.");
  }

  if (content.length === 0) {
    throw new Error("The model provider returned no text response.");
  }

  return {
    content,
    promptTokens,
    completionTokens,
    estimatedCostUsd: null,
  };
}

export async function requestModelResponse(
  model: CatalogModel,
  apiKey: string,
  prompt: string,
  signal: AbortSignal,
  fetcher: typeof fetch = fetch,
  onDelta: StreamDeltaHandler = () => {},
): Promise<ModelResponse> {
  if (
    apiKey.length === 0 ||
    apiKey.length > MAX_API_KEY_LENGTH ||
    prompt.trim().length === 0 ||
    prompt.length > MAX_PROMPT_LENGTH ||
    !/^[A-Za-z0-9._-]+\/[A-Za-z0-9._:-]+$/.test(model.id)
  ) {
    throw new Error("The request details are invalid.");
  }

  const response = await fetcher(CHAT_COMPLETIONS_URL, {
    method: "POST",
    headers: {
      Accept: "text/event-stream",
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: model.id,
      messages: [{ role: "user", content: prompt }],
      max_completion_tokens: MAX_OUTPUT_TOKENS,
      stream: true,
      stream_options: { include_usage: true },
    }),
    cache: "no-store",
    credentials: "omit",
    mode: "cors",
    redirect: "error",
    referrerPolicy: "no-referrer",
    signal,
  });

  if (!response.ok) {
    throw new Error(errorForStatus(response.status));
  }

  const streamedResponse = await readChatStream(response, onDelta);
  return {
    ...streamedResponse,
    estimatedCostUsd: estimateCost(
      model,
      streamedResponse.promptTokens,
      streamedResponse.completionTokens,
    ),
  };
}
