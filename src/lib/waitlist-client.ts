import { waitlistSchema, type WaitlistSubmission } from "./waitlist";

export const waitlistEndpoint = "/api/waitlist";
type WaitlistReply = { ok?: unknown; error?: unknown };

// Resolves only when AYANN's Netlify function reports that the database stored the email.
export async function submitWaitlist(input: WaitlistSubmission) {
  const data = waitlistSchema.parse(input);
  let response: Response;
  try {
    response = await fetch(waitlistEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: data.email, consent: true, website: "" }),
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new Error("We couldn't confirm your registration. Please check your connection before trying again.");
  }
  if (response.status === 429) throw new Error("Too many attempts. Please wait a minute and try again.");
  let payload: WaitlistReply | null = null;
  if ((response.headers.get("content-type") ?? "").includes("application/json")) {
    payload = (await response.json().catch(() => null)) as WaitlistReply | null;
  }
  // Anything other than the function's own JSON reply (a preview or a page) is never a registration.
  if (!payload || typeof payload !== "object") {
    throw new Error("Email signup runs on AYANN's Netlify site. Your email has not been saved here.");
  }
  if (response.ok && payload.ok === true) return;
  if (response.status === 400 && typeof payload.error === "string") throw new Error(payload.error);
  throw new Error("We couldn't save your email. Please try again.");
}
