<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## AYANN implementation rules
- Keep launch timestamps in `src/lib/launch.ts` as explicit ISO instants; never derive them from runtime or deployment time, so refreshes cannot restart the timer.
- Preserve the existing pixel artwork and composition; animate watch hands with CSS and memoize the watch to avoid per-frame React renders.
- Use Netlify Forms only for new registrations; validate with the shared Zod schema before encoded AJAX submission. Native Netlify processing owns server-side handling, not app server functions.
- Keep static `public/netlify-forms.html` fields in sync with `src/lib/netlify-waitlist.ts`. On Netlify, Nitro auto-selects its netlify preset and writes static files to `dist` itself; keep exactly one form definition there (no `dist/client` duplicate) and fail the build if it is missing.
- Verify Netlify's static response before POST to avoid fake preview success; never claim native Forms provides unique-email enforcement or custom server-side Zod validation.
- Preserve `bun run build`, the `dist` publish directory and GitHub synchronization; no app-owned Google credentials are needed for Netlify Forms.
