import { handleWaitlistRequest } from "../../netlify/lib/waitlist-handler";

async function saveSheet(email: string, registeredAt: string) {
  const url = process.env["AYANN_SHEET_URL"];
  const key = process.env["AYANN_SHEET_KEY"];
  if (
    !url ||
    !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url) ||
    !key ||
    !/^[a-f0-9]{64}$/.test(key)
  )
    return false;
  const signal = AbortSignal.timeout(16000);
  let response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, consent: true, key, registeredAt }),
    redirect: "manual",
    signal,
  });
  // Apps Script serves ContentService replies from a one-time URL. Never forward the POST.
  if ([302, 303].includes(response.status)) {
    const location = response.headers.get("location");
    if (!location || new URL(location).origin !== "https://script.googleusercontent.com")
      return false;
    response = await fetch(location, { redirect: "error", signal });
  }
  if (!response.ok || !response.headers.get("content-type")?.includes("application/json"))
    return false;
  return (await response.json())?.ok === true;
}

// This key is scoped to the waitlist RPC. Never put a database admin key in the client.
async function saveDatabase(email: string, registeredAt: string) {
  const { AYANN_DB_URL: url, AYANN_DB_PUBLIC: apiKey, AYANN_DB_TOKEN: token } = process.env;
  if (!url || !/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) || !apiKey || !token) return false;
  const response = await fetch(url + "/rest/v1/rpc/ayann_register", {
    method: "POST",
    headers: { apikey: apiKey, "content-type": "application/json" },
    body: JSON.stringify({ p_email: email, p_registered_at: registeredAt, p_token: token }),
    redirect: "error",
    signal: AbortSignal.timeout(6000),
  });
  return response.ok && (await response.json()) === true;
}

async function save(email: string) {
  const registeredAt = new Date().toISOString();
  // Wait for both bounded writes so serverless shutdown cannot cancel the slower one.
  const [sheet, database] = await Promise.allSettled([
    saveSheet(email, registeredAt),
    saveDatabase(email, registeredAt),
  ]);
  const sheetsOK = sheet.status === "fulfilled" && sheet.value;
  const dbOK = database.status === "fulfilled" && database.value;
  if (process.env["AYANN_DB_URL"] && sheetsOK !== dbOK)
    console.warn(sheetsOK ? "AYANN: database retry needed" : "AYANN: sheet retry needed");
  return sheetsOK || dbOK;
}

export function vercelWaitlist(request: Request) {
  if (new URL(request.url).pathname === "/api/waitlist-sync") {
    return Promise.resolve(new Response(null, { status: 410 }));
  }
  return handleWaitlistRequest(request, { save });
}
