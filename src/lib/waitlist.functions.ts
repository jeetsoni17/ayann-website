import { createServerFn } from "@tanstack/react-start";
import { waitlistSchema } from "./waitlist";

// Public launch signup: validation is enforced here, not only in the modal.
// No public handler returns sheet contents or subscriber email addresses.
export const registerWaitlist = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => waitlistSchema.parse(input))
  .handler(async ({ data }) => {
    const { saveWaitlist } = await import("./waitlist.server");
    return saveWaitlist(data);
  });