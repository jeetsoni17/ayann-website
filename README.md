# Ayann Website

Design a visually striking, unconventional, full-screen countdown landing page for an upcoming premium watch brand launch.

The creative direction should combine nostalgic 8-bit and 16-bit pixel art, experimental editorial design, vintage digital watches and contemporary luxury watchmaking.

**Visual style**
- Warm ivory background with deep black typography and subtle burgundy accents.
- Oversized pixel-style typography combined with elegant classical typography.
- Subtle pixelated textures and fine grid patterns.
- Sharp rectangular elements rather than rounded components.
- Asymmetrical but carefully balanced composition.
- A playful, artistic and sophisticated aesthetic.

**Main screen**
- Place the brand logo at the top.
- Display an oversized headline: "GOOD THINGS TAKE TIME."
- Create a large, beautifully detailed pixel-art mechanical wristwatch as the centrepiece.
- Animate the seconds hand, mechanical gears and small pixel details.
- Integrate the live countdown naturally into the composition using oversized retro digital numerals.
- Display days, hours, minutes and seconds.
- Make the countdown the main focal point alongside the watch illustration.

**Call to action**
- Add a distinctive pixel-style button reading "I HAVE TIME."
- Include a small caption underneath: "Join the launch waitlist."
- Give the button a playful retro pressed-state animation.

**Creative details**
- Add small pixel-art gears and mechanical watch components around the composition.
- Introduce subtle cursor-responsive movements.
- Include a miniature pixel character working on a watch.
- Add a small animated message: "Currently working around the clock."
- Use playful micro-interactions without overwhelming the design.

**Layout**
- Keep everything within a single full-screen landing page on desktop.
- No additional sections, conventional navigation, product listings or scrolling content.
- Create an equally distinctive mobile layout.
- Use generous whitespace and intentional visual hierarchy.

The final result should look like an experimental website featured on Awwwards, combining the personality of a retro video game with the refinement of an independent luxury watchmaker.

Do not create a generic coming-soon template. Make the design bold, quirky, nostalgic, unexpected and memorable while retaining a premium brand identity.

Focus exclusively on the frontend design and countdown experience. Do not develop backend integrations or additional pages at this stage.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://ayann-website.vercel.app

### Vercel deployment

Use the TanStack Start preset and Node.js 24. Vercel runs the Bun commands in
`vercel.json`. Nitro automatically emits the Build Output API files. To deploy
manually from a linked checkout, run `vercel deploy --prod`.

The production project uses a private Vercel Blob store connected through
`BLOB_READ_WRITE_TOKEN`. Initialize a **new** store once with an empty JSON
array in `waitlist.json`. Never overwrite an existing waitlist. The signup
route checks consent and uses conditional writes to prevent lost updates.
Keep the production firewall rule on `/api/waitlist` at 5 requests per IP
per minute. Preview builds have no production storage credentials.

The spreadsheet's bound Apps Script is a separate copy of `scripts/Waitlist.gs`.
For an existing installation, change only its SOURCE to
`https://ayann-website.vercel.app/api/waitlist-sync`, save and run
`syncWaitlist` to verify access. The existing timer and pairing still apply.
The Vercel and Netlify stores are independent. Previous spreadsheet rows are
preserved and matched by normalized email. Keep the spreadsheet private.

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/99dc3fc0-517c-4168-9583-4e20dffb358b).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
