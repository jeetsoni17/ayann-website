import type { SQL } from "waddler";
import type { WaitlistStore } from "./waitlist-handler";

// The unique constraint on email is the duplicate guard, so simultaneous sign-ups cannot create two rows.
export function createWaitlistStore(sql: SQL): WaitlistStore {
  return {
    async save(email) {
      const inserted = await sql<{ id: string }>`
        INSERT INTO ayann_waitlist (email, consent) VALUES (${email}, TRUE)
        ON CONFLICT (email) DO NOTHING
        RETURNING id`;
      if (inserted.length === 1) return true;
      const existing = await sql<{ id: string }>`SELECT id FROM ayann_waitlist WHERE email = ${email}`;
      return existing.length === 1;
    },
  };
}
