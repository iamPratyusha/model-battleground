import { useMemo, useState } from "react";
import type { CatalogModel } from "../catalog/types";

export function BattleModelPicker({
  models,
  selectedIds,
  selectedCount,
  maxSelectedModels,
  onToggle,
}: {
  models: CatalogModel[];
  selectedIds: string[];
  selectedCount: number;
  maxSelectedModels: number;
  onToggle: (id: string) => void;
}) {
  const [search, setSearch] = useState("");

  const visibleModels = useMemo(() => {
    const term = search.trim().toLowerCase();
    return models
      .filter(
        (model) =>
          term.length === 0 ||
          `${model.name} ${model.provider} ${model.id}`
            .toLowerCase()
            .includes(term),
      )
      .slice(0, 30);
  }, [models, search]);

  return (
    <fieldset className="battle__models">
      <legend>
        Choose two or three models
        <span>
          {selectedCount} / {maxSelectedModels} selected
        </span>
      </legend>
      <label className="battle__search">
        <input
          aria-label="Search models"
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by model or provider"
          type="search"
          value={search}
        />
      </label>
      {visibleModels.length > 0 ? (
        <div className="battle__choices">
          {visibleModels.map((model) => {
            const checked = selectedIds.includes(model.id);
            return (
              <label className="battle__choice" key={model.id}>
                <input
                  checked={checked}
                  disabled={!checked && selectedCount >= maxSelectedModels}
                  onChange={() => onToggle(model.id)}
                  type="checkbox"
                />
                <span>
                  <strong>{model.name}</strong>
                  <small>{model.provider}</small>
                </span>
              </label>
            );
          })}
        </div>
      ) : (
        <p className="battle__empty">
          {models.length === 0
            ? "The model catalog is not available yet."
            : "No models match that search."}
        </p>
      )}
      {models.length > visibleModels.length && search.trim() === "" && (
        <p className="battle__hint">
          Showing the first {visibleModels.length} models. Search to find
          another.
        </p>
      )}
    </fieldset>
  );
}
