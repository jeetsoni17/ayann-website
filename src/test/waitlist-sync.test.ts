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

it("reconciles an existing Sheet, overlapping runs and a retry after a failed page", () => {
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
  let fail = true;
  const fetchPage = vi.fn((_url: string, options: { payload: string }) => {
    const first = JSON.parse(options.payload).after === "0";
    const emails = first
      ? ["existing@example.com", "new@example.com", "NEW@example.com"]
      : ["last@example.com"];
    return {
      getResponseCode: () => (!first && fail ? 503 : 200),
      getContentText: () =>
        JSON.stringify({
          rows: emails.map((email) => ({ email, registered_at: "2026-12-01T00:00:00Z" })),
          next: first ? "3" : null,
        }),
    };
  });
  const sync = runInNewContext(readFileSync("scripts/Waitlist.gs", "utf8") + "\nsyncWaitlist", {
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ({
        getId: () => "1JhDv77re6xb7tODONJ3W-AaMgtunzyZ8xwUgUfWTbt0",
        getSheetByName: () => sheet,
      }),
      flush: vi.fn(),
    },
    PropertiesService: { getUserProperties: () => ({ getProperty: () => key }) },
    UrlFetchApp: { fetch: fetchPage },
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
  sync();
  expect(fetchPage).not.toHaveBeenCalled();
  locked = false;
  expect(() => sync()).toThrow("503");
  fail = false;
  sync();
  sync();
  expect(values.map((r) => r[0])).toEqual([
    "Email",
    " Existing@Example.com ",
    "new@example.com",
    "last@example.com",
  ]);
});
