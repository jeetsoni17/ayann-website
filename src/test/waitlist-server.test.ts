import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { saveWaitlist } from "@/lib/waitlist.server";

describe("Waitlist server safeguards", () => {
  beforeEach(() => {
    vi.stubEnv("LOVABLE_API_KEY", "unit-test-only");
    vi.stubEnv("GOOGLE_SHEETS_API_KEY", "unit-test-only");
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });
  it("rejects invalid consent before contacting Sheets", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(saveWaitlist({ email: "person@example.com", consent: false as unknown as true })).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("does not append another row for an existing normalized email", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ values: [["person@example.com"]] }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await saveWaitlist({ email: "PERSON@example.com", consent: true })).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ method: "GET" });
  });
  it("never reports success when a spreadsheet append fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ values: [] }))
      .mockResolvedValueOnce(new Response("Unavailable", { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await saveWaitlist({ email: "person@example.com", consent: true })).toMatchObject({ ok: false });
  });
  it("requires confirmed row creation, not merely an HTTP success", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ values: [] }))
      .mockResolvedValueOnce(Response.json({ updates: { updatedRows: 0 } }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await saveWaitlist({ email: "person@example.com", consent: true })).toMatchObject({ ok: false });
  });
});