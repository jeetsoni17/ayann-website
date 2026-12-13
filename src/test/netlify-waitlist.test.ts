import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { encodeNetlifyWaitlist, netlifyForm, submitNetlifyWaitlist } from "@/lib/netlify-waitlist";

const input = { email: "person+launch@example.com", consent: true } as const;
const definition = readFileSync("public/netlify-forms.html", "utf8");
function hostedDefinition() {
  return new Response(definition, { headers: { "x-nf-request-id": "unit-test-netlify-response" } });
}
afterEach(() => vi.unstubAllGlobals());
describe("Netlify Forms waitlist", () => {
  it("keeps static form and AJAX fields in sync", () => {
    expect(definition).toContain(`name="${netlifyForm.name}"`);
    expect(definition).toContain(`action="${netlifyForm.endpoint}"`);
    expect(definition).toContain(netlifyForm.marker);
    for (const field of new URLSearchParams(encodeNetlifyWaitlist(input)).keys()) expect(definition).toContain(`name="${field}"`);
    expect(definition).toContain('data-netlify="true"');
    expect(definition).toContain('data-netlify-honeypot="bot-field"');
  });
  it("properly encodes email and explicit consent", () => {
    const encoded = encodeNetlifyWaitlist(input);
    expect(encoded).toContain("person%2Blaunch%40example.com");
    const fields = new URLSearchParams(encoded);
    expect(fields.get("email")).toBe(input.email);
    expect(fields.get("consent")).toContain("I agree");
    expect(fields.get("bot-field")).toBe("");
  });
  it("rejects invalid consent before contacting Netlify", async () => {
    const mock = vi.fn(); vi.stubGlobal("fetch", mock);
    await expect(submitNetlifyWaitlist({ email: input.email, consent: false as unknown as true })).rejects.toThrow();
    expect(mock).not.toHaveBeenCalled();
  });
  it("never treats a local static 200 as a saved registration", async () => {
    const mock = vi.fn().mockResolvedValue(new Response(definition)); vi.stubGlobal("fetch", mock);
    await expect(submitNetlifyWaitlist(input)).rejects.toThrow("Netlify deployment");
    expect(mock).toHaveBeenCalledTimes(1);
  });
  it("rejects SSR pages even when hosted on Netlify", async () => {
    const mock = vi.fn().mockResolvedValue(new Response("<html>AYANN app</html>", { headers: { "x-nf-request-id": "unit-test" } }));
    vi.stubGlobal("fetch", mock);
    await expect(submitNetlifyWaitlist(input)).rejects.toThrow("Netlify deployment");
    expect(mock).toHaveBeenCalledTimes(1);
  });
  it("only succeeds after an accepted POST to the static endpoint", async () => {
    const mock = vi.fn().mockResolvedValueOnce(hostedDefinition()).mockResolvedValueOnce(new Response("", { status: 200 }));
    vi.stubGlobal("fetch", mock);
    await expect(submitNetlifyWaitlist(input)).resolves.toBeUndefined();
    expect(mock.mock.calls[1]?.[0]).toBe(netlifyForm.endpoint);
    expect(mock.mock.calls[1]?.[1]).toMatchObject({ method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: encodeNetlifyWaitlist(input) });
  });
  it("does not show success when Netlify rejects the POST", async () => {
    const mock = vi.fn().mockResolvedValueOnce(hostedDefinition()).mockResolvedValueOnce(new Response("Unavailable", { status: 503 }));
    vi.stubGlobal("fetch", mock);
    await expect(submitNetlifyWaitlist(input)).rejects.toThrow("couldn't save");
  });
});