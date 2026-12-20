import { createHash, timingSafeEqual } from "node:crypto";

// SHA-256 of the Apps Script user's random key. Empty disables all reads until paired.
export const fingerprint = "1366f069092b238555c600b794e990d26ddfab5c80316bb547974cd4c139a30d";

type Page = { id: string; email: string; registered_at: string }[];
export const pageSize = 500;

export async function syncRequest(
  request: Request,
  fingerprint: string,
  read: (after: string) => Promise<Page>,
) {
  const reply = (status: number, body: object = {}) =>
    Response.json(body, {
      status,
      headers: { "Cache-Control": "private, no-store", "X-AYANN-Sync-Version": "1" },
    });
  if (request.method !== "POST") return reply(405);
  const token = request.headers.get("authorization")?.match(/^Bearer ([a-f0-9-]{72})$/i)?.[1];
  if (
    !token ||
    !/^[a-f0-9]{64}$/.test(fingerprint) ||
    !timingSafeEqual(createHash("sha256").update(token).digest(), Buffer.from(fingerprint, "hex"))
  ) {
    return reply(403);
  }
  const input = await request.json().catch(() => null);
  const after = input?.after;
  if (
    typeof after !== "string" ||
    !/^(0|[1-9]\d{0,18})$/.test(after) ||
    BigInt(after) > 9223372036854775807n
  ) {
    return reply(400);
  }
  try {
    const page = await read(after);
    const rows = page.map(({ email, registered_at }) => ({ email, registered_at }));
    return reply(200, { rows, next: page.length === pageSize ? page.at(-1)?.id : null });
  } catch {
    return reply(503);
  }
}
