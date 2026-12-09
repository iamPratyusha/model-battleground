import { withSecurityHeaders } from "./security-headers";

export interface WorkerEnv {
  readonly ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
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
};

export default worker;
