import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { createHash, randomUUID } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { pageSize, syncRequest } from "../../netlify/lib/waitlist-sync";

const key = randomUUID() + randomUUID();
const hash = createHash("sha256").update(key).digest("hex");
function post(token = key, after = "0") {
  return new Request("https://example.com/api/waitlist-sync", {
    method: "POST",
    headers: { Authorization: "Bearer " + token },
    body: JSON.stringify({ after }),
  });
}

describe("private Sheets sync", () => {
  it("denies missing pairing, wrong credentials and the public hash before reading", async () => {
    const read = vi.fn();
    expect((await syncRequest(post(), "", read)).status).toBe(403);
    for (const token of ["", hash, randomUUID() + randomUUID()]) {
      expect((await syncRequest(post(token), hash, read)).status).toBe(403);
    }
    expect((await syncRequest(post(key, "-1"), hash, read)).status).toBe(400);
    expect(read).not.toHaveBeenCalled();
  });
  it("paginates without exposing database IDs in subscriber records or caching", async () => {
    const row = { email: "a@example.com", registered_at: "2026-12-01T00:00:00Z" };
    const read = vi.fn(async () => Array(pageSize).fill({ ...row, id: "9007199254740993" }));
    const response = await syncRequest(post(key, "10"), hash, read);
    expect(read).toHaveBeenCalledWith("10");
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(await response.json()).toEqual({
      rows: Array(pageSize).fill(row),
      next: "9007199254740993",
    });
    expect(await (await syncRequest(post(), hash, async () => [])).json()).toEqual({
      rows: [],
      next: null,
    });
  });
  it("never exposes database failures", async () => {
    const response = await syncRequest(post(), hash, async () => {
      throw Error("private");
    });
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({});
  });
});

it("authenticates writes, handles lock contention and prevents duplicates", () => {
  const values = [["Email"], [" Existing@Example.com "]];
  const sheet = {
    getLastRow: () => values.length,
    getMaxRows: () => 1000,
    getRange: () => ({
      getValue: () => "Email",
      getValues: () => values,
      setNumberFormat: () => ({ setValues: (rows: string[][]) => values.push(...rows) }),
    }),
  };
  let locked = true;
  const code = readFileSync("scripts/Waitlist.gs", "utf8").replace(/[a-f0-9]{64}/, hash);
  const submit = runInNewContext(code + "\ndoPost", {
    Utilities: {
      DigestAlgorithm: { SHA_256: "sha256" },
      computeDigest: (algo: string, value: string) =>
        Array.from(createHash(algo).update(value).digest()),
    },
    ContentService: {
      MimeType: { JSON: "json" },
      createTextOutput: (text: string) => ({ setMimeType: () => JSON.parse(text).ok }),
    },
    SpreadsheetApp: {
      openById: () => ({
        getId: () => "1JhDv77re6xb7tODONJ3W-AaMgtunzyZ8xwUgUfWTbt0",
        getSheetByName: () => sheet,
      }),
      flush: vi.fn(),
    },
    LockService: {
      getScriptLock: () => ({
        tryLock: () => {
          if (locked) return false;
          locked = true;
          return true;
        },
        releaseLock: () => {
          locked = false;
        },
      }),
    },
  });
  const send = (email: string, secret = key) =>
    submit({ postData: { contents: JSON.stringify({ email, key: secret, consent: true }) } });
  expect(send("new@example.com")).toBe(false);
  locked = false;
  expect(send("other@example.com", "invalid")).toBe(false);
  expect(send("existing@example.com")).toBe(true);
  expect(send("new@example.com")).toBe(true);
  expect(send(" NEW@example.com ")).toBe(true);
  expect(values.map((row) => row[0])).toEqual([
    "Email",
    " Existing@Example.com ",
    "new@example.com",
  ]);
});
