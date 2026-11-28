# تداخل · InteractCheck (working name)

Free, bilingual (Arabic RTL default / English LTR) **educational** drug interaction checker.
Add 2–10 medicines; every possible interaction shows a severity level, a plain-language explanation
and a real sentence quoted from a current FDA label, with a link to DailyMed.

> **SAMPLE DATA, NOT FOR CLINICAL USE.** For education only. This does not replace a pharmacist
> or doctor. Never start, stop, or change a medicine because of this site.

## Run it

```bash
npm install
npm run dev            # local preview at http://localhost:5173 (only on your computer)
npm test               # Vitest: search, matching, data validation, colour contrast
npm run build:preview  # one self-contained HTML file in dist-preview/
npm run e2e            # Playwright browser checks (needs build:preview first)
npm run build          # production site in dist/ for hosting
```

## Update the data

The data has two parts, kept apart on purpose:

| File | What it holds | Who writes it |
|---|---|---|
| `scripts/drugs.source.json` | Medicines: generic name, Arabic name, brands, drug class, words other labels use for it | You |
| `scripts/pairs.source.json` | Pairs to check, with severity, one-sentence mechanism and effect (en + ar) | You (teaching layer) |
| `src/data/drugs.json`, `src/data/interactions.json` | What the app loads | **Generated**, do not edit |

After editing either source file:

```bash
npm run data:fetch   # downloads current FDA labels from openFDA (public, no key)
npm run data:build   # finds a real label sentence for each pair and writes src/data/*.json
npm test             # validates the result
```

`data:build` **drops any pair whose labels do not mention the other medicine** (by name or drug class),
and never quotes sentences with doses or "stop/discontinue" wording. It prints which pairs were kept or dropped.

## Update the translations

All text is in `src/i18n/strings.ts`: one `en` object and one `ar` object with the same shape
(TypeScript stops the build if a key is missing). The feedback email is `FEEDBACK_EMAIL` at the top of
that file; while it is `""` the feedback button is disabled and a demo notice is shown.

## Themes

`src/styles.css` defines the three themes (Clinical Light, Night Ward, High Contrast) as CSS variables on
`[data-theme]`. `src/test/contrast.test.ts` reads those variables and fails if any text pair drops below
4.5:1 or any severity line/icon below 3:1.

## Packages and why

| Package | Why |
|---|---|
| react, react-dom | UI |
| @radix-ui/react-popover | Accessible "Display" settings panel (focus, Escape, outside click) |
| lucide-react | Severity and UI icons |
| fuse.js | Typo-tolerant search |
| zod | Validates the data files when the app loads |
| clsx, tailwind-merge | Class name helper (shadcn/ui convention) |
| tailwindcss, postcss, autoprefixer | Styling with logical (RTL-safe) utilities |
| vite, @vitejs/plugin-react, typescript | Build |
| vite-plugin-singlefile | One-file preview build |
| vitest, @types/node | Unit tests |

Playwright is not a project dependency; `e2e/check.mjs` uses the Playwright installed on the machine.

## Hosting

Free options: **Netlify** (`public/_redirects` included) or **Vercel** (`vercel.json` included).
Build with `npm run build` and deploy `dist/`. Before going public, replace `YOUR-DOMAIN` in
`public/robots.txt` and `public/sitemap.xml`. Nothing is published, bought or enabled automatically.

## Privacy

The medicine list lives only in memory. Theme, text size and language are stored in the browser
(`localStorage`, wrapped in try/catch: the site works when storage is blocked). The site makes no network
requests of its own and has no analytics, accounts, keys or credentials.
