import { waitlistSchema, type WaitlistSubmission } from "./waitlist";
import { waitlistConfig } from "./waitlist-config";

type SheetsValues = { values?: string[][]; updates?: { updatedRows?: number } };
type SaveResult = { ok: true } | { ok: false; error: string };

export async function saveWaitlist(input: WaitlistSubmission): Promise<SaveResult> {
  const data = waitlistSchema.parse(input);
  const apiKey = process.env["LOVABLE_API_KEY"];
  const connectionKey = process.env["GOOGLE_SHEETS_API_KEY"];
  const spreadsheetId = waitlistConfig.spreadsheetId;
  if (!apiKey || !connectionKey || !spreadsheetId) {
    return { ok: false, error: "Registration is not open yet. Please check back soon. Your email has not been saved." };
  }
  const headers = { Authorization: `Bearer ${apiKey}`, "X-Connection-Api-Key": connectionKey, "Content-Type": "application/json" };
  const base = `https://connector-gateway.lovable.dev/google_sheets/v4/spreadsheets/${spreadsheetId}/values`;
  async function request(path: string, init: RequestInit): Promise<SheetsValues> {
    const response = await fetch(`${base}/${path}`, { ...init, headers, signal: AbortSignal.timeout(15000) });
    if (!response.ok) {
      // Do not log response bodies: Sheets errors can include subscriber data.
      console.error("Google Sheets waitlist request failed", response.status);
      throw new Error("Unable to save registration");
    }
    return response.json() as Promise<SheetsValues>;
  }
  try {
    // Sheets has no unique constraint or atomic compare-and-append. This bounded
    // check prevents sequential duplicates, but not simultaneous first signups.
    let foundEnd = false;
    for (let start = 2; start <= 10002; start += 1000) {
      const result = await request(`${waitlistConfig.sheetName}!A${start}:A${start + 999}`, { method: "GET" });
      const rows = result.values ?? [];
      if (rows.some((row) => row[0]?.trim().toLowerCase() === data.email)) return { ok: true };
      if (rows.length < 1000) { foundEnd = true; break; }
    }
    // Fail closed rather than skipping duplicate checks on an oversized list.
    if (!foundEnd) return { ok: false, error: "Registration is temporarily unavailable. Please try again later." };
    const result = await request(`${waitlistConfig.sheetName}!A:C:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, {
      method: "POST",
      body: JSON.stringify({ majorDimension: "ROWS", values: [[data.email, "Launch email consent granted — v1", new Date().toISOString()]] }),
    });
    if (result.updates?.updatedRows !== 1) throw new Error("Write was not confirmed");
    return { ok: true };
  } catch {
    return { ok: false, error: "We couldn't save your email. Please try again." };
  }
}