import { useEffect, useState } from "react";
import { isCatalogSnapshot } from "./normalize";
import type { CatalogSnapshot } from "./types";

export interface CatalogState {
  snapshot: CatalogSnapshot | null;
  loading: boolean;
  error: string | null;
}

export function useCatalog(): CatalogState {
  const [state, setState] = useState<CatalogState>({
    snapshot: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    const controller = new AbortController();

    async function loadCatalog() {
      try {
        const response = await fetch("/api/catalog", {
          headers: { Accept: "application/json" },
          cache: "no-store",
          credentials: "omit",
          redirect: "error",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Catalog request failed.");
        }

        const payload: unknown = await response.json();
        if (!isCatalogSnapshot(payload)) {
          throw new Error("Catalog response is invalid.");
        }

        setState({ snapshot: payload, loading: false, error: null });
      } catch {
        if (!controller.signal.aborted) {
          setState({
            snapshot: null,
            loading: false,
            error: "The model catalog is temporarily unavailable.",
          });
        }
      }
    }

    void loadCatalog();
    return () => controller.abort();
  }, []);

  return state;
}
