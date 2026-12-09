import type { CatalogModel } from "../catalog/types";

export interface BattleResult {
  model: CatalogModel;
  status: "loading" | "success" | "error";
  content?: string;
  elapsedMs?: number;
  firstTokenMs?: number | null;
  generationTokensPerSecond?: number | null;
  promptTokens?: number | null;
  completionTokens?: number | null;
  estimatedCostUsd?: number | null;
  error?: string;
}

function costLabel(value: number | null | undefined): string {
  if (value === null || value === undefined) return "Not reported";
  return `~${new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 6,
  }).format(value)}`;
}

export function BattleResults({
  results,
  running,
}: {
  results: BattleResult[];
  running: boolean;
}) {
  return (
    <section
      aria-busy={running}
      aria-label="Model responses"
      className="battle__results"
    >
      {results.length === 0 ? (
        <p className="battle__empty">
          The answer lanes are ready when you are.
        </p>
      ) : (
        <ol className="battle__cards">
          {results.map((result) => (
            <li className="battle-card" key={result.model.id}>
              <header className="battle-card__header">
                <div>
                  <p className="eyebrow">{result.model.provider}</p>
                  <h3>{result.model.name}</h3>
                </div>
                <span
                  className={`battle-card__state battle-card__state--${result.status}`}
                >
                  {result.status === "loading"
                    ? "Running"
                    : result.status === "success"
                      ? "Complete"
                      : "Unavailable"}
                </span>
              </header>
              {result.status === "loading" && !result.content && (
                <p className="battle-card__message" role="status">
                  Waiting for the model…
                </p>
              )}
              {result.content && (
                <p className="battle-card__answer">{result.content}</p>
              )}
              {result.status === "error" && (
                <p className="battle-card__message" role="alert">
                  {result.error}
                </p>
              )}
              {result.status === "success" && (
                <dl className="battle-card__metrics">
                  <div>
                    <dt>Full response</dt>
                    <dd>{result.elapsedMs?.toLocaleString()} ms</dd>
                  </div>
                  <div>
                    <dt>First token</dt>
                    <dd>
                      {result.firstTokenMs === null ||
                      result.firstTokenMs === undefined
                        ? "Not reported"
                        : `${result.firstTokenMs?.toLocaleString()} ms`}
                    </dd>
                  </div>
                  <div>
                    <dt>Approx. generation speed</dt>
                    <dd>
                      {result.generationTokensPerSecond === null ||
                      result.generationTokensPerSecond === undefined
                        ? "Not reported"
                        : `${result.generationTokensPerSecond} tokens/s`}
                    </dd>
                  </div>
                  <div>
                    <dt>Input / output tokens</dt>
                    <dd>
                      {result.promptTokens ?? "—"} /{" "}
                      {result.completionTokens ?? "—"}
                    </dd>
                  </div>
                  <div>
                    <dt>Estimated cost</dt>
                    <dd>{costLabel(result.estimatedCostUsd)}</dd>
                  </div>
                </dl>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
