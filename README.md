# تداخل · InteractCheck (working name)

Live site: https://where-i-hide-my-stuff.github.io/InteractCheck/

- Top-level files (`index.html`, `404.html`, `assets/`, `sitemap.xml`, …) are the **built website** GitHub Pages serves.
- `source/` is the **React + TypeScript source**. See `source/README.md` for updating data and translations.

## Update the live site
```bash
cd source
npm install
npm run build:gh
```
Copy everything inside `source/dist/` to the top level of this repo (replacing the old files), commit and push.

SAMPLE DATA, NOT FOR CLINICAL USE. For education only.
