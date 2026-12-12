import { describe, expect, it, vi } from "vitest";
import { subscribeToNewsletter } from "./newsletter";

describe("Honest launch subscriptions", () => {
  it("does not report success without a connected service", async () => {
    const fetcher = vi.fn();
    await expect(subscribeToNewsletter("hello@example.com", undefined, fetcher)).rejects.toThrow("isn’t open");
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("requires confirmed subscription, not just a successful request", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ subscribed: false })));
    await expect(subscribeToNewsletter("hello@example.com", "https://example.com/subscribe", fetcher)).rejects.toThrow("hasn’t been confirmed");
  });
});