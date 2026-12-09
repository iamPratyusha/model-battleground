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

  it("presents the battle arena, model catalog, and direct-provider status", () => {
    const markup = renderToStaticMarkup(<Site />);

    expect(markup).toContain("Direct-to-provider beta");
    expect(markup).toContain("OpenRouter API key");
    expect(markup).toContain("Model rankings");
    expect(markup).toContain("The model catalog is not available yet.");
    expect(markup).toContain("Your key bypasses this website.");
  });

  it("uses the mascot image in both wordmarks", () => {
    const markup = renderToStaticMarkup(<Site />);

    expect(markup.match(/src="\/mascot\.png"/g)).toHaveLength(2);
  });
});
