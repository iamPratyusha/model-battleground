import { withSecurityHeaders } from "./security-headers";
import {
  readCatalog,
  refreshCatalog,
  type CatalogStore,
} from "../features/catalog/refresh";

export interface WorkerEnv {
  readonly ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
  readonly MODEL_CATALOG: CatalogStore;
}

const CREDENTIAL_FIELD_PATTERN =
  /(?:^|[-_])(?:api[_-]?key|access[_-]?(?:key|token)|auth(?:orization)?(?:[_-]?token)?|credential|credentials|key|password|passwd|secret|token)(?:$|[-_])/i;

function containsCredentialField(request: Request, url: URL): boolean {
  return (
    [...url.searchParams.keys()].some((name) =>
      CREDENTIAL_FIELD_PATTERN.test(name),
    ) ||
    [...request.headers.keys()].some((name) =>
      CREDENTIAL_FIELD_PATTERN.test(name),
    )
  );
}

function respond(
  request: Request,
  status: number,
  message: string,
  headers?: HeadersInit,
): Response {
  const responseHeaders = new Headers({
    "Content-Type": "text/plain; charset=utf-8",
  });
  new Headers(headers).forEach((value, name) => {
    responseHeaders.set(name, value);
  });

  return secureResponse(
    request,
    new Response(request.method === "HEAD" ? null : message, {
      status,
      headers: responseHeaders,
    }),
  );
}

function secureResponse(request: Request, response: Response): Response {
  return withSecurityHeaders(response, {
    development: import.meta.env.DEV,
    secureTransport: new URL(request.url).protocol === "https:",
  });
}

async function serveCatalog(
  request: Request,
  store: CatalogStore,
): Promise<Response> {
  try {
    const cachedSnapshot = await readCatalog(store);
    const needsBenchmarkRefresh =
      cachedSnapshot?.models.some(
        (model) => model.artificialAnalysis === undefined,
      ) ?? false;
    const snapshot =
      cachedSnapshot === null || needsBenchmarkRefresh
        ? await refreshCatalog(store)
        : cachedSnapshot;
    return secureResponse(
      request,
      new Response(request.method === "HEAD" ? null : JSON.stringify(snapshot), {
        headers: {
          "Cache-Control": "no-store",
          "Content-Type": "application/json; charset=utf-8",
        },
      }),
    );
  } catch (error) {
    console.error(
      "Catalog request failed.",
      error instanceof Error ? error.message : "Unknown error.",
    );
    return respond(request, 503, "Catalog temporarily unavailable.", {
      "Cache-Control": "no-store",
      "Retry-After": "60",
    });
  }
}

const worker = {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return respond(request, 405, "Method Not Allowed", {
        Allow: "GET, HEAD",
      });
    }

    const url = new URL(request.url);

    if (containsCredentialField(request, url)) {
      return respond(
        request,
        400,
        "Credentials are not accepted by this service.",
      );
    }

    if (url.pathname === "/api/catalog") {
      return serveCatalog(request, env.MODEL_CATALOG);
    }

    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      return respond(request, 404, "Not Found");
    }

    try {
      return secureResponse(request, await env.ASSETS.fetch(request));
    } catch {
      console.error("Static asset fetch failed.");
      return respond(request, 500, "Internal Server Error");
    }
  },

  async scheduled(
    _controller: { cron: string; scheduledTime: number },
    env: WorkerEnv,
  ): Promise<void> {
    try {
      await refreshCatalog(env.MODEL_CATALOG);
    } catch (error) {
      console.error(
        "Scheduled catalog refresh failed.",
        error instanceof Error ? error.message : "Unknown error.",
      );
      throw error;
    }
  },
};

export default worker;
