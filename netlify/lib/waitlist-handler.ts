import { waitlistSchema } from "../../src/lib/waitlist";

// Resolves true only when the database confirms the email is stored.
export type WaitlistStore = { save(email: string): Promise<boolean> };

const MAX_BODY_BYTES = 2048;

function reply(status: number, body: { ok: boolean; error?: string }, headers: Record<string, string> = {}) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

// The response never says whether an email was new or already registered, and never returns subscriber data.
export async function handleWaitlistRequest(request: Request, store: WaitlistStore): Promise<Response> {
  if (request.method !== "POST") return reply(405, { ok: false, error: "Method not allowed." }, { Allow: "POST" });
  if (!sameOrigin(request)) return reply(403, { ok: false, error: "This request is not allowed." });
  if (!(request.headers.get("content-type") ?? "").includes("application/json")) {
    return reply(415, { ok: false, error: "Unsupported request." });
  }
  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) return reply(413, { ok: false, error: "Request too large." });
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return reply(400, { ok: false, error: "Please check your details." });
  }
  if (typeof body !== "object" || body === null) return reply(400, { ok: false, error: "Please check your details." });
  const fields = body as Record<string, unknown>;
  // Honeypot: real visitors never see or fill this field.
  if (typeof fields["website"] !== "string" || fields["website"].trim() !== "") {
    return reply(400, { ok: false, error: "We couldn't submit this registration." });
  }
  const parsed = waitlistSchema.safeParse({ email: fields["email"], consent: fields["consent"] });
  if (!parsed.success) return reply(400, { ok: false, error: parsed.error.issues[0]?.message ?? "Please check your details." });
  try {
    if (await store.save(parsed.data.email)) return reply(200, { ok: true });
    console.error("AYANN waitlist: the database did not confirm storage.");
  } catch (error) {
    // Log the failure type only; never the subscriber's email.
    console.error("AYANN waitlist: storage failed.", error instanceof Error ? error.name : "unknown error");
  }
  return reply(503, { ok: false, error: "We couldn't save your email. Please try again." });
}
