import { access, copyFile, readFile, rm } from "node:fs/promises";

// Netlify registers forms by parsing static HTML in the publish directory (`dist`).
// On Netlify, Nitro's netlify preset writes static files straight into `dist`, so
// Vite already copies public/netlify-forms.html there; a second copy in
// `dist/client` would only be a stray duplicate definition of the same form.
// Other builds (cloudflare-module) put static files in `dist/client`.
const source = "public/netlify-forms.html";
const onNetlify = process.env.NETLIFY === "true";
const target = onNetlify ? "dist/netlify-forms.html" : "dist/client/netlify-forms.html";

const exists = (path: string) => access(path).then(() => true, () => false);

if (!(await exists(target))) await copyFile(source, target);
if (onNetlify) await rm("dist/client/netlify-forms.html", { force: true });

const html = await readFile(target, "utf8");
const forms = html.match(/<form\b[^>]*\bdata-netlify="true"/g) ?? [];
if (forms.length !== 1 || !html.includes('name="ayann-waitlist"')) {
  throw new Error(`AYANN form definition at ${target} is missing or duplicated; Netlify would not detect it.`);
}
console.log(`AYANN Netlify form definition ready at ${target} (${onNetlify ? "Netlify build" : "non-Netlify build"}).`);
