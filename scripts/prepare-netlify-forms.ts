import { copyFile, mkdir } from "node:fs/promises";

// Keep Netlify's existing `dist` publish directory and also support the
// framework's `dist/client` static output. Netlify scans real HTML, not SSR.
for (const directory of ["dist", "dist/client"]) {
  await mkdir(directory, { recursive: true });
  await copyFile("public/netlify-forms.html", `${directory}/netlify-forms.html`);
}
console.log("Prepared AYANN's static Netlify form in dist and dist/client.");