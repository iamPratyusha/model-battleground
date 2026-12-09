import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Site } from "./Site";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Missing website root element.");
}

createRoot(rootElement).render(
  <StrictMode>
    <Site />
  </StrictMode>,
);
