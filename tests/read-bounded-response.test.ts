import { describe, expect, it, vi } from "vitest";
import { readBoundedResponseText } from "../src/shared/read-bounded-response";

describe("bounded response reader", () => {
  it("reads a response within the byte limit", async () => {
    const response = new Response("short response");

    await expect(readBoundedResponseText(response, 15)).resolves.toBe(
      "short response",
    );
  });

  it("cancels a response that exceeds the byte limit", async () => {
    const cancel = vi.fn();
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode("too long"));
      },
      cancel,
    });

    await expect(
      readBoundedResponseText(new Response(stream), 4),
    ).rejects.toThrow("size limit");
    expect(cancel).toHaveBeenCalledOnce();
  });
});
