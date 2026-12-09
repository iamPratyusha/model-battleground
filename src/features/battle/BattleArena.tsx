import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { CatalogModel } from "../catalog/types";
import { BattleForm } from "./BattleForm";
import { BattleResults, type BattleResult } from "./BattleResults";
import { requestModelResponse } from "./openrouter-client";
import "./BattleArena.css";

const MAX_SELECTED_MODELS = 3;
const MAX_BATTLE_DURATION_MS = 90_000;

function publicErrorMessage(error: unknown, signal: AbortSignal): string {
  if (signal.reason === "unmounted") return "";
  if (signal.reason === "timeout") return "Timed out after 90 seconds.";
  if (signal.aborted) return "Request stopped.";
  if (error instanceof Error && error.message !== "Failed to fetch") {
    return error.message;
  }
  return "Could not reach OpenRouter. Check the connection and try again.";
}

export function BattleArena({ models }: { models: CatalogModel[] }) {
  const [apiKey, setApiKey] = useState("");
  const [prompt, setPrompt] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const [running, setRunning] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [results, setResults] = useState<BattleResult[]>([]);
  const activeController = useRef<AbortController | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      activeController.current?.abort("unmounted");
    };
  }, []);

  const selectedModels = useMemo(
    () =>
      selectedIds
        .map((id) => models.find((model) => model.id === id))
        .filter((model): model is CatalogModel => model !== undefined),
    [models, selectedIds],
  );

  function toggleModel(id: string) {
    setSelectedIds((current) => {
      if (current.includes(id)) {
        return current.filter((selectedId) => selectedId !== id);
      }
      if (current.length >= MAX_SELECTED_MODELS) return current;
      return [...current, id];
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (activeController.current !== null) return;
    setFormError(null);

    if (apiKey.trim().length === 0 || prompt.trim().length === 0) {
      setFormError("Add your OpenRouter key and a prompt to continue.");
      return;
    }
    if (prompt.length > 4000) {
      setFormError("Keep the prompt under 4,000 characters.");
      return;
    }
    if (selectedModels.length < 2) {
      setFormError("Choose at least two models for a fair comparison.");
      return;
    }
    if (!consent) {
      setFormError("Confirm where your key and prompt will be sent.");
      return;
    }

    const controller = new AbortController();
    activeController.current = controller;
    const timeout = setTimeout(
      () => controller.abort("timeout"),
      MAX_BATTLE_DURATION_MS,
    );
    setRunning(true);
    setResults(
      selectedModels.map((model) => ({
        model,
        status: "loading",
      })),
    );

    const completed = await Promise.all(
      selectedModels.map(async (model): Promise<BattleResult> => {
        const startedAt = performance.now();
        let firstTokenMs: number | null = null;
        let streamedContent = "";
        let pendingContent = "";
        let flushTimer: ReturnType<typeof setTimeout> | null = null;

        const flushContent = () => {
          if (pendingContent.length === 0 || !mounted.current) return;
          const chunk = pendingContent;
          pendingContent = "";
          setResults((current) =>
            current.map((result) =>
              result.model.id === model.id
                ? { ...result, content: `${result.content ?? ""}${chunk}` }
                : result,
            ),
          );
        };

        try {
          const response = await requestModelResponse(
            model,
            apiKey.trim(),
            prompt,
            controller.signal,
            undefined,
            (delta) => {
              if (firstTokenMs === null) {
                firstTokenMs = Math.round(performance.now() - startedAt);
              }
              streamedContent += delta;
              pendingContent += delta;
              if (flushTimer === null) {
                flushTimer = setTimeout(() => {
                  flushTimer = null;
                  flushContent();
                }, 50);
              }
            },
          );
          if (flushTimer !== null) clearTimeout(flushTimer);
          flushContent();
          const elapsedMs = Math.round(performance.now() - startedAt);
          const generationMs =
            firstTokenMs === null ? null : elapsedMs - firstTokenMs;
          const generationTokensPerSecond =
            response.completionTokens !== null &&
            generationMs !== null &&
            generationMs > 0
              ? Math.round(
                  (response.completionTokens * 1000) / generationMs * 10,
                ) / 10
              : null;

          return {
            model,
            status: "success",
            content: response.content,
            elapsedMs,
            firstTokenMs,
            generationTokensPerSecond,
            promptTokens: response.promptTokens,
            completionTokens: response.completionTokens,
            estimatedCostUsd: response.estimatedCostUsd,
          };
        } catch (error) {
          if (flushTimer !== null) clearTimeout(flushTimer);
          flushContent();
          return {
            model,
            status: "error",
            content: streamedContent,
            error: publicErrorMessage(error, controller.signal),
          };
        }
      }),
    );

    clearTimeout(timeout);
    if (mounted.current && controller.signal.reason !== "unmounted") {
      setResults(completed);
      setRunning(false);
    }
    if (activeController.current === controller) {
      activeController.current = null;
    }
  }

  function stopBattle() {
    activeController.current?.abort("user");
  }

  function forgetKey() {
    setApiKey("");
  }

  return (
    <section
      aria-labelledby="battle-title"
      className="battle section-wrap"
      id="battle"
    >
      <div className="section-heading">
        <p className="eyebrow">02 / The arena</p>
        <h2 id="battle-title">One prompt. Separate providers. Your call.</h2>
      </div>

      <div className="battle__body">
        <p className="battle__intro">
          Run the same prompt against two or three models at once. Results stay
          in this page; nothing is saved or sent through our Worker.
        </p>

        <BattleForm
          apiKey={apiKey}
          consent={consent}
          formError={formError}
          maxSelectedModels={MAX_SELECTED_MODELS}
          models={models}
          onApiKeyChange={setApiKey}
          onConsentChange={setConsent}
          onForget={forgetKey}
          onPromptChange={setPrompt}
          onStop={stopBattle}
          onSubmit={handleSubmit}
          onToggleModel={toggleModel}
          prompt={prompt}
          running={running}
          selectedCount={selectedModels.length}
          selectedIds={selectedIds}
        />

        <p className="battle__security">
          The key remains in page memory only. Use a restricted OpenRouter key
          and review your provider’s billing and data terms before sending
          sensitive prompts.
        </p>

        <BattleResults results={results} running={running} />

        <p className="battle__footnote">
          Cost is an estimate based on listed rates and returned token usage.
          OpenRouter routing and provider billing can produce a different
          charge.
        </p>
      </div>
    </section>
  );
}
