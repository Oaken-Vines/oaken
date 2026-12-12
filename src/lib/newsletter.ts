export class NewsletterUnavailableError extends Error {
  constructor() { super("Our launch list isn’t open just yet. Please check back soon."); }
}

// Connect a public HTTPS subscription endpoint when the email provider is ready.
// The endpoint must validate consent, rate-limit submissions, and keep credentials server-side.
// Never return a success state without a confirmed provider response.
export async function subscribeToNewsletter(email: string, endpoint: string | undefined, fetcher: typeof fetch = fetch) {
  if (!endpoint) throw new NewsletterUnavailableError();
  if (!endpoint.startsWith("https://")) throw new Error("The launch list is temporarily unavailable.");
  const response = await fetcher(endpoint, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, consent: true, source: "oaken-launch" }),
  });
  if (!response.ok) throw new Error("We couldn’t add you to the list. Please try again later.");
  const result: unknown = await response.json();
  if (typeof result !== "object" || result === null || !("subscribed" in result) || result.subscribed !== true) {
    throw new Error("Your subscription hasn’t been confirmed. Please try again later.");
  }
}