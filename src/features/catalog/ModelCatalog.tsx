import { useMemo, useState } from "react";
import type { CatalogModel } from "./types";
import type { CatalogState } from "./use-catalog";
import "./ModelCatalog.css";

type ModelFilter = "all" | "open" | "hosted";
type ModelSort =
  | "intelligence"
  | "coding"
  | "input"
  | "output"
  | "context"
  | "name";

function isModelFilter(value: string): value is ModelFilter {
  return value === "all" || value === "open" || value === "hosted";
}

function isModelSort(value: string): value is ModelSort {
  return (
    value === "input" ||
    value === "output" ||
    value === "context" ||
    value === "intelligence" ||
    value === "coding" ||
    value === "name"
  );
}

function priceLabel(value: number | null): string {
  if (value === null) return "Not listed";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 4,
  }).format(value);
}

function contextLabel(value: number | null): string {
  if (value === null) return "Not listed";
  return `${new Intl.NumberFormat("en-US").format(value)} tokens`;
}

function scoreLabel(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 1,
  }).format(value);
}

function isStale(checkedAt: string): boolean {
  const ageInDays = (Date.now() - Date.parse(checkedAt)) / 86_400_000;
  return !Number.isFinite(ageInDays) || ageInDays > 9;
}

function compareNullableNumber(
  left: number | null,
  right: number | null,
  descending = false,
): number {
  if (left === null) return right === null ? 0 : 1;
  if (right === null) return -1;
  return descending ? right - left : left - right;
}

export function sortModels(
  models: CatalogModel[],
  sort: ModelSort,
): CatalogModel[] {
  return [...models].sort((left, right) => {
    switch (sort) {
      case "intelligence":
        return compareNullableNumber(
          left.artificialAnalysis?.intelligenceIndex ?? null,
          right.artificialAnalysis?.intelligenceIndex ?? null,
          true,
        );
      case "coding":
        return compareNullableNumber(
          left.artificialAnalysis?.codingIndex ?? null,
          right.artificialAnalysis?.codingIndex ?? null,
          true,
        );
      case "input":
        return compareNullableNumber(
          left.inputUsdPerMillion,
          right.inputUsdPerMillion,
        );
      case "output":
        return compareNullableNumber(
          left.outputUsdPerMillion,
          right.outputUsdPerMillion,
        );
      case "context":
        return compareNullableNumber(
          left.contextTokens,
          right.contextTokens,
          true,
        );
      case "name":
        return left.name.localeCompare(right.name);
    }
  });
}

function ModelLinks({ model }: { model: CatalogModel }) {
  return (
    <span className="catalog__links">
      {model.officialUrl && (
        <a href={model.officialUrl} target="_blank" rel="noopener noreferrer">
          Provider
        </a>
      )}
      {model.weightsUrl && (
        <a href={model.weightsUrl} target="_blank" rel="noopener noreferrer">
          Weights
        </a>
      )}
      <a href={model.listingUrl} target="_blank" rel="noopener noreferrer">
        Listing
      </a>
    </span>
  );
}

export function ModelCatalog({ state }: { state: CatalogState }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ModelFilter>("all");
  const [sort, setSort] = useState<ModelSort>("input");

  const models = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const filtered = (state.snapshot?.models ?? []).filter((model) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "open" && model.isOpenWeight) ||
        (filter === "hosted" && !model.isOpenWeight);
      const matchesQuery =
        normalizedQuery.length === 0 ||
        `${model.name} ${model.provider} ${model.id}`
          .toLowerCase()
          .includes(normalizedQuery);

      return matchesFilter && matchesQuery;
    });

    return sortModels(filtered, sort);
  }, [filter, query, sort, state.snapshot]);
  const hasIntelligenceScores =
    state.snapshot?.models.some(
      (model) =>
        model.artificialAnalysis?.intelligenceIndex !== null &&
        model.artificialAnalysis?.intelligenceIndex !== undefined,
    ) ?? false;
  const hasCodingScores =
    state.snapshot?.models.some(
      (model) =>
        model.artificialAnalysis?.codingIndex !== null &&
        model.artificialAnalysis?.codingIndex !== undefined,
    ) ?? false;
  const scoreCount = Number(hasIntelligenceScores) + Number(hasCodingScores);

  return (
    <section
      aria-labelledby="catalog-title"
      className="catalog section-wrap"
      id="models"
    >
      <div className="section-heading">
        <p className="eyebrow">03 / A living model index</p>
        <h2 id="catalog-title">Compare the terms behind the names.</h2>
      </div>

      <div className="catalog__body">
        <p className="catalog__intro">
          Compare benchmark indices, access, context window, and published token
          prices. Each dimension is ranked on its own; there is no blended
          score.
        </p>

        {state.loading && (
          <p aria-busy="true" className="catalog__state" role="status">
            Loading the latest model data…
          </p>
        )}

        {state.error && (
          <p className="catalog__state catalog__state--error" role="alert">
            {state.error} Try refreshing the page.
          </p>
        )}

        {state.snapshot && (
          <>
            <div className="catalog__meta">
              <span>
                Source checked{" "}
                {new Date(state.snapshot.source.checkedAt).toLocaleString()}
              </span>
              <span>
                {isStale(state.snapshot.source.checkedAt)
                  ? "Data may be stale"
                  : "Refreshes weekly"}
              </span>
            </div>

            <div className="catalog__controls">
              <label>
                <span>Find a model</span>
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Name, provider, or ID"
                />
              </label>
              <label>
                <span>Access</span>
                <select
                  value={filter}
                  onChange={(event) => {
                    if (isModelFilter(event.target.value)) {
                      setFilter(event.target.value);
                    }
                  }}
                >
                  <option value="all">All models</option>
                  <option value="open">Open weights</option>
                  <option value="hosted">Hosted models</option>
                </select>
              </label>
              <label>
                <span>Rank by</span>
                <select
                  value={sort}
                  onChange={(event) => {
                    if (isModelSort(event.target.value)) {
                      setSort(event.target.value);
                    }
                  }}
                >
                  <option value="input">Lowest input price</option>
                  <option value="output">Lowest output price</option>
                  <option value="context">Largest context</option>
                  {hasIntelligenceScores && (
                    <option value="intelligence">AA intelligence index</option>
                  )}
                  {hasCodingScores && (
                    <option value="coding">AA coding index</option>
                  )}
                  <option value="name">Model name</option>
                </select>
              </label>
            </div>

            <div className="catalog__table-wrap">
              <table
                className={`catalog__table catalog__table--scores-${scoreCount}`}
              >
                <caption className="visually-hidden">
                  Models ranked by the selected metric
                </caption>
                <colgroup>
                  <col className="catalog__column--model" />
                  <col className="catalog__column--access" />
                  <col className="catalog__column--context" />
                  <col className="catalog__column--price" />
                  <col className="catalog__column--price" />
                  {hasIntelligenceScores && (
                    <col className="catalog__column--score" />
                  )}
                  {hasCodingScores && (
                    <col className="catalog__column--score" />
                  )}
                  <col className="catalog__column--sources" />
                </colgroup>
                <thead>
                  <tr>
                    <th scope="col">Model</th>
                    <th scope="col">Access</th>
                    <th scope="col">Context</th>
                    <th scope="col">Input / 1M</th>
                    <th scope="col">Output / 1M</th>
                    {hasIntelligenceScores && (
                      <th scope="col">AA intelligence</th>
                    )}
                    {hasCodingScores && <th scope="col">AA coding</th>}
                    <th scope="col">Sources</th>
                  </tr>
                </thead>
                <tbody>
                  {models.slice(0, 60).map((model, index) => (
                    <tr key={model.id}>
                      <td>
                        <span className="catalog__rank">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="catalog__model-name">
                          {model.name}
                        </span>
                        <span className="catalog__provider">
                          {model.provider}
                        </span>
                      </td>
                      <td>
                        {model.isOpenWeight ? "Open weights" : "Hosted"}
                        <span
                          aria-hidden="true"
                          className="catalog__mobile-label"
                        >
                          Access
                        </span>
                      </td>
                      <td>
                        {contextLabel(model.contextTokens)}
                        <span
                          aria-hidden="true"
                          className="catalog__mobile-label"
                        >
                          Context
                        </span>
                      </td>
                      <td>
                        {priceLabel(model.inputUsdPerMillion)}
                        <span
                          aria-hidden="true"
                          className="catalog__mobile-label"
                        >
                          Input / 1M
                        </span>
                      </td>
                      <td>
                        {priceLabel(model.outputUsdPerMillion)}
                        <span
                          aria-hidden="true"
                          className="catalog__mobile-label"
                        >
                          Output / 1M
                        </span>
                      </td>
                      {hasIntelligenceScores && (
                        <td>
                          {scoreLabel(
                            model.artificialAnalysis?.intelligenceIndex,
                          )}
                          <span
                            aria-hidden="true"
                            className="catalog__mobile-label"
                          >
                            AA intelligence
                          </span>
                        </td>
                      )}
                      {hasCodingScores && (
                        <td>
                          {scoreLabel(model.artificialAnalysis?.codingIndex)}
                          <span
                            aria-hidden="true"
                            className="catalog__mobile-label"
                          >
                            AA coding
                          </span>
                        </td>
                      )}
                      <td>
                        <ModelLinks model={model} />
                        <span
                          aria-hidden="true"
                          className="catalog__mobile-label"
                        >
                          Sources
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {models.length === 0 && (
              <p className="catalog__state" role="status">
                No models match these filters.
              </p>
            )}
            {models.length > 60 && (
              <p className="catalog__footnote">
                Showing 60 of {models.length} matching models. Refine your
                search to narrow the list.
              </p>
            )}
            <p className="catalog__footnote">
              Open weights do not necessarily mean an OSI-approved open-source
              license. Prices are listed by OpenRouter and may differ by route.
            </p>
            <p className="catalog__footnote">
              Benchmark indices are from{" "}
              <a
                href="https://artificialanalysis.ai/leaderboards/models"
                rel="noopener noreferrer"
                target="_blank"
              >
                Artificial Analysis
              </a>
              , surfaced through the OpenRouter Models API. Sort each index
              separately; missing scores are not inferred.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
