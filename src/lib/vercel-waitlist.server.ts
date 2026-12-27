import { handleWaitlistRequest } from "../../netlify/lib/waitlist-handler";

async function save(email: string) {
  const url = process.env.AYANN_SHEET_URL;
  const key = process.env.AYANN_SHEET_KEY;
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
    body: JSON.stringify({ email, consent: true, key }),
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

export function vercelWaitlist(request: Request) {
  if (new URL(request.url).pathname === "/api/waitlist-sync") {
    return Promise.resolve(new Response(null, { status: 410 }));
  }
  return handleWaitlistRequest(request, { save });
}
