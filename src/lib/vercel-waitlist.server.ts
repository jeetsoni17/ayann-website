import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import { z } from "zod";
import { handleWaitlistRequest } from "../../netlify/lib/waitlist-handler";
import { fingerprint, pageSize, syncRequest } from "../../netlify/lib/waitlist-sync";

// Initialized once with [] in the private production store. Never replace missing or corrupt data.
const path = "waitlist.json";
const registrations = z.array(
  z.object({
    email: z.string().email(),
    consent: z.literal(true),
    registered_at: z.string().datetime(),
  }),
);

async function readList() {
  // Compressed responses can have a weak ETag that cannot satisfy If-Match.
  // Read the original bytes so conditional writes use the stored version.
  const result = await get(path, {
    access: "private",
    useCache: false,
    headers: { "accept-encoding": "identity" },
  });
  if (!result || result.statusCode !== 200 || !result.blob.etag)
    throw new Error("Waitlist unavailable");
  const rows = registrations.parse(await new Response(result.stream).json());
  return { rows, etag: result.blob.etag };
}

async function save(email: string) {
  // A concurrent write changes the ETag. Retry against fresh data instead of losing a signup.
  for (let attempt = 0; attempt < 5; attempt++) {
    const { rows, etag } = await readList();
    if (rows.some((row) => row.email === email)) return true;
    rows.push({ email, consent: true, registered_at: new Date().toISOString() });
    try {
      await put(path, JSON.stringify(rows), {
        access: "private",
        addRandomSuffix: false,
        ifMatch: etag,
        contentType: "application/json",
      });
      return true;
    } catch (error) {
      if (!(error instanceof BlobPreconditionFailedError)) throw error;
      await new Promise((resolve) => setTimeout(resolve, Math.random() * 100 * (attempt + 1)));
    }
  }
  return false;
}

export function vercelWaitlist(request: Request) {
  if (new URL(request.url).pathname === "/api/waitlist-sync") {
    return syncRequest(request, fingerprint, async (after) => {
      const { rows } = await readList();
      const start = Number(after);
      return rows
        .slice(start, start + pageSize)
        .map((row, i) => ({ ...row, id: String(start + i + 1) }));
    });
  }
  return handleWaitlistRequest(request, { save });
}
