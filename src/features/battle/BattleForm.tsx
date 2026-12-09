import type { FormEventHandler } from "react";
import type { CatalogModel } from "../catalog/types";
import { BattleModelPicker } from "./BattleModelPicker";

export function BattleForm({
  apiKey,
  prompt,
  consent,
  formError,
  running,
  models,
  selectedIds,
  selectedCount,
  maxSelectedModels,
  onApiKeyChange,
  onPromptChange,
  onConsentChange,
  onToggleModel,
  onSubmit,
  onStop,
  onForget,
}: {
  apiKey: string;
  prompt: string;
  consent: boolean;
  formError: string | null;
  running: boolean;
  models: CatalogModel[];
  selectedIds: string[];
  selectedCount: number;
  maxSelectedModels: number;
  onApiKeyChange: (value: string) => void;
  onPromptChange: (value: string) => void;
  onConsentChange: (value: boolean) => void;
  onToggleModel: (id: string) => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onStop: () => void;
  onForget: () => void;
}) {
  return (
    <form className="battle__form" noValidate onSubmit={onSubmit}>
      <div className="battle__setup">
        <label className="battle__field">
          <span>
            OpenRouter API key
            <a
              href="https://openrouter.ai/settings/keys"
              rel="noopener noreferrer"
              target="_blank"
            >
              Get a key
            </a>
          </span>
          <input
            autoComplete="off"
            maxLength={512}
            onChange={(event) => onApiKeyChange(event.target.value)}
            type="password"
            value={apiKey}
          />
        </label>

        <label className="battle__field">
          <span>Your prompt</span>
          <textarea
            maxLength={4000}
            onChange={(event) => onPromptChange(event.target.value)}
            placeholder="Give every model the same task…"
            rows={5}
            value={prompt}
          />
          <span className="battle__count">
            {prompt.length.toLocaleString()} / 4,000 characters
          </span>
        </label>
      </div>

      <BattleModelPicker
        maxSelectedModels={maxSelectedModels}
        models={models}
        onToggle={onToggleModel}
        selectedCount={selectedCount}
        selectedIds={selectedIds}
      />

      <label className="battle__consent">
        <input
          checked={consent}
          onChange={(event) => onConsentChange(event.target.checked)}
          type="checkbox"
        />
        <span>
          I understand my key and prompt go to OpenRouter, then the selected
          model providers. This site does not store or relay them.
        </span>
      </label>

      {formError && (
        <p className="battle__error" role="alert">
          {formError}
        </p>
      )}

      <div className="battle__actions">
        <button
          className="battle__run"
          disabled={running || models.length === 0}
          type="submit"
        >
          {running ? "Models are responding…" : "Run the comparison"}
        </button>
        {running ? (
          <button
            className="battle__secondary"
            onClick={onStop}
            type="button"
          >
            Stop requests
          </button>
        ) : (
          <button
            className="battle__secondary"
            onClick={onForget}
            type="button"
          >
            Forget key
          </button>
        )}
      </div>
    </form>
  );
}
