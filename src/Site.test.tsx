import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Site } from "./Site";

describe("Site", () => {
  it("introduces Model Battleground with one primary heading", () => {
    const markup = renderToStaticMarkup(<Site />);

    expect(markup).toContain("<h1");
    expect(markup.match(/<h1(?:\s|>)/g)).toHaveLength(1);
    expect(markup).toContain("Model Battleground");
  });

  it("clearly labels the current setup as in progress", () => {
    const markup = renderToStaticMarkup(<Site />);

    expect(markup).toContain("Foundation in progress");
  });
});
