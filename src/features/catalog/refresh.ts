import {
  isCatalogSnapshot,
  normalizeOpenRouterCatalog,
} from "./normalize";
import type { CatalogSnapshot } from "./types";
import { readBoundedResponseText } from "../../shared/read-bounded-response";

export const CATALOG_KEY = "catalog:v1";
const MODELS_URL = new URL("https://openrouter.ai/api/v1/models");
const MAX_UPSTREAM_BYTES = 2_500_000;
const UPSTREAM_TIMEOUT_MS = 15_000;

export interface CatalogStore {
  get(
    key: string,
    options?: { cacheTtl?: number; type?: "text" },
  ): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
}

async function fetchJson(
  url: URL,
  fetcher: typeof fetch,
): Promise<unknown> {
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    UPSTREAM_TIMEOUT_MS,
  );

  try {
    const response = await fetcher(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
      credentials: "omit",
      redirect: "manual",
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Catalog source returned HTTP ${response.status}.`);
    }

    const body = await readBoundedResponseText(response, MAX_UPSTREAM_BYTES);

    try {
      return JSON.parse(body) as unknown;
    } catch {
      throw new Error("Catalog source returned invalid JSON.");
    }
  } finally {
    clearTimeout(timeout);
  }
}

export async function refreshCatalog(
  store: CatalogStore,
  fetcher: typeof fetch = fetch,
  now: Date = new Date(),
): Promise<CatalogSnapshot> {
  const sourceData = await fetchJson(MODELS_URL, fetcher);
  const snapshot = normalizeOpenRouterCatalog(sourceData, now.toISOString());

  await store.put(CATALOG_KEY, JSON.stringify(snapshot));
  return snapshot;
}

export async function readCatalog(
  store: CatalogStore,
): Promise<CatalogSnapshot | null> {
  const value = await store.get(CATALOG_KEY, {
    type: "text",
    cacheTtl: 60,
  });
  if (value === null) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(value) as unknown;
  } catch {
    throw new Error("Stored catalog snapshot is invalid JSON.");
  }

  if (!isCatalogSnapshot(parsed)) {
    throw new Error("Stored catalog snapshot failed validation.");
  }

  return parsed;
}
