import { describe, expect, it } from "vitest";
import { withSecurityHeaders } from "../src/worker/security-headers";

describe("Worker security headers", () => {
  it("adds a restrictive CSP without inline script execution or wildcard origins", () => {
    const response = withSecurityHeaders(new Response("site"));
    const policy = response.headers.get("Content-Security-Policy");

    expect(policy).toContain("default-src 'self'");
    expect(policy).toContain("connect-src 'self' https://openrouter.ai");
    expect(policy).toContain("script-src 'self'");
    expect(policy).toContain("script-src-attr 'none'");
    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).not.toContain("*");
    expect(policy).not.toContain("script-src 'self' 'unsafe-inline'");
    expect(policy).not.toContain("script-src-attr 'unsafe-inline'");
  });

  it("allows GSAP inline style mutations without allowing inline scripts", () => {
    const response = withSecurityHeaders(new Response("site"));
    const policy = response.headers.get("Content-Security-Policy");

    expect(policy).toContain("style-src-attr 'unsafe-inline'");
    expect(policy).not.toContain("script-src 'self' 'unsafe-inline'");
  });

  it("preserves the original status, body, and headers", async () => {
    const response = withSecurityHeaders(
      new Response("Not found", {
        status: 404,
        headers: { "Content-Type": "text/plain" },
      }),
      { secureTransport: true },
    );

    expect(response.status).toBe(404);
    expect(response.headers.get("Content-Type")).toBe("text/plain");
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(response.headers.get("Strict-Transport-Security")).toBe(
      "max-age=31536000",
    );
    expect(await response.text()).toBe("Not found");
  });

  it("does not enable HSTS for local HTTP responses", () => {
    const response = withSecurityHeaders(new Response("local"));

    expect(response.headers.has("Strict-Transport-Security")).toBe(false);
  });

  it("allows Vite's inline development preamble only in development mode", () => {
    const development = withSecurityHeaders(new Response("dev"), {
      development: true,
    });
    const production = withSecurityHeaders(new Response("prod"));

    expect(development.headers.get("Content-Security-Policy")).toContain(
      "script-src 'self' 'unsafe-inline'",
    );
    expect(development.headers.get("Content-Security-Policy")).toContain(
      "connect-src 'self' https://openrouter.ai",
    );
    expect(production.headers.get("Content-Security-Policy")).toContain(
      "script-src 'self'",
    );
    expect(production.headers.get("Content-Security-Policy")).not.toContain(
      "script-src 'self' 'unsafe-inline'",
    );
  });
});
