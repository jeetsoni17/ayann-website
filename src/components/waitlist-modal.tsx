import * as Dialog from "@radix-ui/react-dialog";
import { useMutation } from "@tanstack/react-query";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { waitlistSchema, type WaitlistSubmission } from "@/lib/waitlist";
import { submitNetlifyWaitlist, netlifyForm } from "@/lib/netlify-waitlist";

// Netlify handles storage; never claim success for a failed submission.
export function WaitlistModal({ children }: { children: ReactNode }) {
  const registration = useMutation({ mutationFn: (data: WaitlistSubmission) => submitNetlifyWaitlist(data) });
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "success">("idle");
  const [error, setError] = useState("");
  const inFlight = useRef(false);
  const emailInput = useRef<HTMLInputElement>(null);

  async function register(event: FormEvent) {
    event.preventDefault();
    if (inFlight.current || status === "success") return;
    const parsed = waitlistSchema.safeParse({ email, consent });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check your details.");
      if (parsed.error.issues.some((issue) => issue.path[0] === "email")) emailInput.current?.focus();
      return;
    }
    const form = event.currentTarget as HTMLFormElement;
    const trap = new FormData(form).get("bot-field");
    if (typeof trap === "string" && trap.trim()) {
      setError("We couldn't submit this registration. Please try again.");
      return;
    }
    inFlight.current = true;
    setStatus("loading");
    setError("");
    try {
      await registration.mutateAsync(parsed.data);
      setStatus("success");
      setEmail("");
    } catch (failure) {
      setStatus("idle");
      setError(failure instanceof Error ? failure.message : "We couldn't save your email. Please try again.");
    } finally {
      inFlight.current = false;
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>{children}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="waitlist-overlay fixed inset-0 z-50 bg-foreground/60" />
        <Dialog.Content className="waitlist-panel pixel-grid fixed left-1/2 top-1/2 z-50 w-[calc(100%-2.5rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 border-2 border-foreground bg-background p-6 text-foreground shadow-[8px_8px_0_var(--burgundy)] sm:p-10" onOpenAutoFocus={(event) => { event.preventDefault(); emailInput.current?.focus(); }}>
          <Dialog.Close aria-label="Close waitlist" className="pixel-close absolute right-3 top-3 border border-foreground px-2 py-1 font-pixel text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burgundy">×</Dialog.Close>
          <p className="mb-5 font-pixel text-xs tracking-[0.3em] text-burgundy">AYANN / LAUNCH LIST</p>
          <Dialog.Title className="pr-4 font-pixel text-2xl font-bold leading-tight sm:text-3xl">{status === "success" ? "YOU'RE AHEAD OF TIME." : "YOU'RE RIGHT ON TIME."}</Dialog.Title>
          <Dialog.Description className="mt-4 font-serif text-xl italic">{status === "success" ? "You're officially on the waitlist. We'll see you at launch." : "Be among the first to know when AYANN arrives."}</Dialog.Description>
          {status === "success" ? (
            <div className="pixel-celebration mt-8 flex justify-center gap-5 text-burgundy" aria-hidden="true">{[0, 1, 2, 3, 4].map((i) => <span key={i} style={{ animationDelay: `${i * 80}ms` }} className="font-pixel text-2xl">✦</span>)}</div>
          ) : (
            <form name={netlifyForm.name} method="POST" action={netlifyForm.endpoint} data-netlify="true" data-netlify-honeypot="bot-field" onSubmit={register} noValidate className="mt-7 space-y-5">
              <input type="hidden" name="form-name" value={netlifyForm.name} />
              <p className="sr-only" aria-hidden="true"><label>Leave this empty<input name="bot-field" tabIndex={-1} autoComplete="off" /></label></p>
              <div>
                <label htmlFor="waitlist-email" className="mb-2 block font-pixel text-xs">EMAIL ADDRESS</label>
                <input ref={emailInput} id="waitlist-email" name="email" type="email" autoComplete="email" inputMode="email" maxLength={254} placeholder="Your email address" value={email} onChange={(event) => { setEmail(event.target.value); setError(""); }} disabled={status === "loading"} aria-describedby={error ? "waitlist-error waitlist-privacy" : "waitlist-privacy"} aria-invalid={!!error} className="w-full border-2 border-foreground bg-background px-4 py-3 font-serif text-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burgundy" />
              </div>
              <label className="flex items-start gap-3 font-serif text-base leading-snug">
                <input name="consent" type="checkbox" checked={consent} onChange={(event) => { setConsent(event.target.checked); setError(""); }} disabled={status === "loading"} className="mt-1 size-4 shrink-0 accent-burgundy" />
                <span>I agree to receive launch-related email notifications from AYANN.</span>
              </label>
              <p id="waitlist-privacy" className="font-serif text-sm text-muted-foreground">Your email is used only for AYANN launch updates and is never shown publicly. You can unsubscribe from launch emails.</p>
              {error && <p id="waitlist-error" role="alert" className="font-serif text-base text-burgundy">{error}</p>}
              <button type="submit" disabled={status === "loading"} className="pixel-button w-full bg-foreground px-6 py-4 font-pixel text-sm font-bold tracking-widest text-background shadow-[4px_4px_0_var(--burgundy)] disabled:cursor-wait disabled:opacity-60">{status === "loading" ? "COUNTING YOU IN…" : "COUNT ME IN."}</button>
              <div role="status" className="sr-only">{status === "loading" ? "Saving your registration" : ""}</div>
            </form>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}