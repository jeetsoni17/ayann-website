import { describe, expect, it, vi } from "vitest";
import { vercelWaitlist } from "@/lib/vercel-waitlist.server";

const site = "https://ayann.vercel.app";
function post(email: string, route = "waitlist", origin = site) {
  return new Request(site + "/api/" + route, {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: JSON.stringify({ email, consent: true, website: "" }),
  });
}
import { afterEach, beforeEach } from "vitest";
describe("Sheets signup", () => {
  const send = vi.fn();
  beforeEach(() => {
    vi.stubEnv("AYANN_SHEET_URL", "https://script.google.com/macros/s/test/exec");
    vi.stubEnv("AYANN_SHEET_KEY", "a".repeat(64));
    vi.stubGlobal("fetch", send.mockReset());
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  it("retires polling and rejects foreign submissions", async () => {
    expect((await vercelWaitlist(post("", "waitlist-sync"))).status).toBe(410);
    expect(
      (await vercelWaitlist(post("a@example.com", "waitlist", "https://other.example"))).status,
    ).toBe(403);
    expect(send).not.toHaveBeenCalled();
  });
  it("only sends the secret to the script", async () => {
    send
      .mockResolvedValueOnce(Response.redirect("https://script.googleusercontent.com/result"))
      .mockResolvedValueOnce(Response.json({ ok: true }));
    expect((await vercelWaitlist(post("A@example.com"))).status).toBe(200);
    expect(JSON.parse(send.mock.calls[0]![1].body).email).toBe("a@example.com");
    expect(send.mock.calls[1]![1].body).toBeUndefined();
  });
  it("requires confirmation", async () => {
    send.mockResolvedValueOnce(Response.json({ ok: false }));
    expect((await vercelWaitlist(post("a@example.com"))).status).toBe(503);
  });
  it.each([
    [true, true, 200],
    [true, false, 200],
    [false, true, 200],
    [false, false, 503],
  ] as const)("handles sheets=%s and database=%s", async (sheet, db, status) => {
    vi.stubEnv("AYANN_DB_URL", "https://example.supabase.co");
    vi.stubEnv("AYANN_DB_PUBLIC", "public-test");
    vi.stubEnv("AYANN_DB_TOKEN", "private-test");
    send.mockImplementation(async (url: string, options: RequestInit) => {
      if (url.startsWith("https://script.google.com/")) {
        if (!sheet) throw new Error("offline");
        return Response.json({ ok: true });
      }
      return Response.json(db, { status: db ? 200 : 503 });
    });
    const result = await vercelWaitlist(post("A@example.com"));
    expect(result.status).toBe(status);
    expect(send).toHaveBeenCalledTimes(2);
    expect(JSON.parse(send.mock.calls[1]![1].body)).toEqual({
      p_email: "a@example.com",
      p_registered_at: expect.any(String),
      p_token: "private-test",
    });
    expect(await result.text()).not.toContain("private-test");
  });
});
