import { z } from "zod";

// Shared by the modal and the Netlify function, which validates again before any write.
export const waitlistSchema = z.object({
  email: z.string().trim().max(254, "Email must be 254 characters or fewer.").email("Please enter a valid email address.").transform((email) => email.toLowerCase()),
  consent: z.literal(true, { error: "Please agree to receive AYANN launch emails." }),
});
export type WaitlistSubmission = z.infer<typeof waitlistSchema>;