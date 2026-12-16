import { getDatabase } from "@netlify/database";
import type { Config } from "@netlify/functions";
import { handleWaitlistRequest } from "../lib/waitlist-handler";
import { createWaitlistStore } from "../lib/waitlist-store";

// Netlify injects the database connection at runtime; no credentials live in this repository.
export default async (request: Request) => handleWaitlistRequest(request, createWaitlistStore(getDatabase().sql));

// Netlify blocks an address with HTTP 429 after 5 sign-up attempts per minute.
export const config: Config = {
  path: "/api/waitlist",
  method: "POST",
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
