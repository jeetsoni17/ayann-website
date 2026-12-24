// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

import { writeFileSync } from "node:fs";
import { PNG } from "pngjs";
import { renderWatchBody } from "./src/components/watch/watch-art";

// Generate the static layer from the same pixel grid for dev and production.
// Vite fingerprints the PNG and includes it in the server-rendered page.
const body = renderWatchBody();
const png = new PNG({ width: body.w, height: body.h });
png.data.set(body.data);
writeFileSync("src/components/watch/watch-body.generated.png", PNG.sync.write(png));

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
