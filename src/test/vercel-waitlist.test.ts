import { describe, expect, it, vi } from "vitest";
import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import { vercelWaitlist } from "@/lib/vercel-waitlist.server";

vi.mock("@vercel/blob", () => ({
  get: vi.fn(),
  put: vi.fn(),
  BlobPreconditionFailedError: class extends Error {},
}));

const site = "https://ayann.vercel.app";
function post(email: string, route = "waitlist", origin = site) {
  return new Request(site + "/api/" + route, {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: JSON.stringify({ email, consent: true, website: "" }),
  });
}

describe("Vercel private waitlist", () => {
  it("denies foreign submissions and unauthenticated exports before reading storage", async () => {
    expect(
      (await vercelWaitlist(post("test@example.com", "waitlist", "https://example.com"))).status,
    ).toBe(403);
    expect((await vercelWaitlist(post("", "waitlist-sync"))).status).toBe(403);
    expect(get).not.toHaveBeenCalled();
  });

  it("preserves concurrent signups, deduplicates normalized addresses and requires a private conditional write", async () => {
    let data = "[]";
    let version = 1;
    vi.mocked(get).mockImplementation(
      async () =>
        ({
          statusCode: 200,
          stream: new Response(data).body!,
          blob: { etag: String(version) },
        }) as NonNullable<Awaited<ReturnType<typeof get>>>,
    );
    vi.mocked(put).mockImplementation(async (_, body, options) => {
      expect(options.access).toBe("private");
      if (options.ifMatch !== String(version)) throw new BlobPreconditionFailedError();
      data = String(body);
      version++;
      return {} as Awaited<ReturnType<typeof put>>;
    });
    const results = await Promise.all(
      ["a@example.com", " b@example.com ", "A@example.com"].map((email) =>
        vercelWaitlist(post(email)),
      ),
    );
    expect(results.map((r) => r.status)).toEqual([200, 200, 200]);
    expect(
      JSON.parse(data)
        .map((r: { email: string }) => r.email)
        .sort(),
    ).toEqual(["a@example.com", "b@example.com"]);
    expect(get).toHaveBeenCalledWith("waitlist.json", {
      access: "private",
      useCache: false,
      headers: { "accept-encoding": "identity" },
    });
    expect(version).toBe(3);
  });
});
