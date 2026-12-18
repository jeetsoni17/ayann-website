import { getDatabase } from "@netlify/database";
import type { Config } from "@netlify/functions";
import { pageSize, syncRequest } from "../lib/waitlist-sync";

// SHA-256 of the Apps Script user's random key. Empty disables all reads until paired.
const fingerprint = "1366f069092b238555c600b794e990d26ddfab5c80316bb547974cd4c139a30d";

export default async (request: Request) =>
  syncRequest(request, fingerprint, async (after) => {
    const { sql } = getDatabase();
    return await sql<{ id: string; email: string; registered_at: string }>`
      SELECT w.id::text AS id, w.email, w.registered_at
      FROM ayann_waitlist AS w
      WHERE w.consent IS TRUE AND w.id > ${after}::bigint
      ORDER BY w.id LIMIT ${pageSize}`;
  });

export const config: Config = { path: "/api/waitlist-sync", method: "POST" };
