import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { handleWaitlistRequest } from "../../netlify/lib/waitlist-handler";
import { submitWaitlist, waitlistEndpoint } from "@/lib/waitlist-client";

const site = "https://ayann-website.netlify.app";
function post(body: unknown, headers: Record<string, string> = {}) {
  return new Request(`${site}${waitlistEndpoint}`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: site, ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}
const valid = { email: " Person@Example.com ", consent: true, website: "" };

describe("Waitlist function", () => {
  it("stores a normalized email and confirms only after the database does", async () => {
    const save = vi.fn().mockResolvedValue(true);
    const response = await handleWaitlistRequest(post(valid), { save });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(save).toHaveBeenCalledWith("person@example.com");
  });
  it("rejects an invalid email and missing consent without touching the database", async () => {
    const save = vi.fn();
    expect((await handleWaitlistRequest(post({ ...valid, email: "not-an-email" }), { save })).status).toBe(400);
    expect((await handleWaitlistRequest(post({ ...valid, consent: false }), { save })).status).toBe(400);
    expect(save).not.toHaveBeenCalled();
  });
  it("rejects a filled honeypot", async () => {
    const save = vi.fn();
    expect((await handleWaitlistRequest(post({ ...valid, website: "spam.example" }), { save })).status).toBe(400);
    expect(save).not.toHaveBeenCalled();
  });
  it("rejects requests from other websites and non-POST requests", async () => {
    const save = vi.fn();
    expect((await handleWaitlistRequest(post(valid, { origin: "https://evil.example" }), { save })).status).toBe(403);
    expect((await handleWaitlistRequest(new Request(`${site}${waitlistEndpoint}`), { save })).status).toBe(405);
    expect(save).not.toHaveBeenCalled();
  });
  it("rejects oversized requests", async () => {
    const save = vi.fn();
    expect((await handleWaitlistRequest(post({ ...valid, padding: "x".repeat(3000) }), { save })).status).toBe(413);
    expect(save).not.toHaveBeenCalled();
  });
  it("never reports success when the database fails or does not confirm", async () => {
    const failed = await handleWaitlistRequest(post(valid), { save: vi.fn().mockRejectedValue(new Error("down")) });
    expect(failed.status).toBe(503);
    expect(await failed.json()).toMatchObject({ ok: false });
    expect((await handleWaitlistRequest(post(valid), { save: vi.fn().mockResolvedValue(false) })).status).toBe(503);
  });
  it("limits each address to 5 attempts per minute on the same path the modal calls", () => {
    const source = readFileSync("netlify/functions/waitlist.ts", "utf8");
    expect(source).toContain(`path: "${waitlistEndpoint}"`);
    expect(source).toContain('rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ["ip", "domain"] }');
  });
  it("enforces unique emails and consent in the database", () => {
    const migration = readFileSync("netlify/database/migrations/20261216103000_create_ayann_waitlist.sql", "utf8");
    expect(migration).toContain("CREATE TABLE ayann_waitlist");
    expect(migration).toMatch(/email TEXT NOT NULL UNIQUE/);
    expect(migration).toMatch(/consent BOOLEAN NOT NULL CHECK \(consent\)/);
  });
});

describe("Waitlist modal submission", () => {
  const input = { email: "person@example.com", consent: true } as const;
  afterEach(() => vi.unstubAllGlobals());
  it("succeeds only on the function's confirmed reply", async () => {
    const mock = vi.fn().mockResolvedValue(Response.json({ ok: true }));
    vi.stubGlobal("fetch", mock);
    await expect(submitWaitlist(input)).resolves.toBeUndefined();
    expect(mock.mock.calls[0]?.[0]).toBe(waitlistEndpoint);
    expect(JSON.parse(mock.mock.calls[0]?.[1].body)).toEqual({ email: input.email, consent: true, website: "" });
  });
  it("never treats a page reply as a registration", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html>AYANN</html>", { headers: { "content-type": "text/html" } })));
    await expect(submitWaitlist(input)).rejects.toThrow("has not been saved");
  });
  it("reports storage failures and rate limits as errors", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ ok: false }, { status: 503 })));
    await expect(submitWaitlist(input)).rejects.toThrow("couldn't save");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 429 })));
    await expect(submitWaitlist(input)).rejects.toThrow("Too many attempts");
  });
  it("rejects missing consent before contacting the server", async () => {
    const mock = vi.fn(); vi.stubGlobal("fetch", mock);
    await expect(submitWaitlist({ email: input.email, consent: false as unknown as true })).rejects.toThrow();
    expect(mock).not.toHaveBeenCalled();
  });
});
