import { waitlistSchema, type WaitlistSubmission } from "./waitlist";

export const netlifyForm = {
  name: "ayann-waitlist",
  endpoint: "/netlify-forms.html",
  marker: "ayann-netlify-waitlist-v1",
} as const;

export function encodeNetlifyWaitlist(input: WaitlistSubmission) {
  const data = waitlistSchema.parse(input);
  return new URLSearchParams({
    "form-name": netlifyForm.name,
    email: data.email,
    consent: "I agree to receive launch-related email notifications from AYANN. (v1)",
    "bot-field": "",
  }).toString();
}

export async function submitNetlifyWaitlist(input: WaitlistSubmission) {
  const body = encodeNetlifyWaitlist(input);
  // Confirm static hosting on Netlify before posting. A generic SSR 200 or the
  // local/Lovable static-file server must never become a fake registration.
  let definition: Response;
  try {
    definition = await fetch(netlifyForm.endpoint, { cache: "no-store", signal: AbortSignal.timeout(15000) });
  } catch {
    throw new Error("We couldn't reach email signup. Please check your connection and try again.");
  }
  if (!definition.ok || !definition.headers.has("x-nf-request-id") || !(await definition.text()).includes(netlifyForm.marker)) {
    throw new Error("Email signup needs AYANN's latest Netlify deployment. Your email has not been saved in this preview.");
  }
  let response: Response;
  try {
    response = await fetch(netlifyForm.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new Error("We couldn't confirm your registration. Please check your connection before trying again.");
  }
  if (!response.ok) {
    throw new Error("We couldn't save your email. Please try again. If this continues, AYANN's Netlify form needs checking.");
  }
}