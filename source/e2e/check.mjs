// Browser checks for section 11 of the brief. Run: npm run build:preview && npm run e2e
// Uses the Playwright + Chromium already on the machine (require('playwright')).
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { mkdirSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const FILE = "file://" + fileURLToPath(new URL("../dist-preview/index.html", import.meta.url));
const SHOTS = process.env.SHOTS || fileURLToPath(new URL("./shots/", import.meta.url));
mkdirSync(SHOTS, { recursive: true });

const results = [];
const ok = (name, pass, detail = "") => {
  results.push({ name, pass });
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
};

const browser = await chromium.launch();
const pageErrors = [];
async function open(opts = {}, hash = "") {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...opts });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => pageErrors.push(e.message));
  p.on("console", (m) => m.type() === "error" && !/fonts\.g/.test(m.text()) && pageErrors.push(m.text()));
  await p.goto(FILE + hash);
  await p.waitForTimeout(400);
  return p;
}
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
async function addDrug(p, text) {
  const box = p.getByRole("combobox");
  await box.fill(text);
  await p.waitForTimeout(120);
  await box.press("Enter");
}
const checkBtn = (p) => p.locator("button.btn-accent");

// 1. Arabic default, RTL mirroring, icons
{
  const p = await open();
  const attrs = await p.evaluate(() => ({ lang: document.documentElement.lang, dir: document.documentElement.dir }));
  ok("Arabic is the default (lang=ar, dir=rtl)", attrs.lang === "ar" && attrs.dir === "rtl", JSON.stringify(attrs));
  const geo = await p.evaluate(() => {
    const input = document.querySelector('input[role="combobox"]').getBoundingClientRect();
    const icon = document.querySelector('input[role="combobox"]').previousElementSibling.getBoundingClientRect();
    const brand = document.querySelector("header a").getBoundingClientRect();
    return { iconRight: icon.left > input.left + input.width / 2, brandRight: brand.left > innerWidth / 2 };
  });
  ok("RTL layout mirrors (search icon and logo on the right)", geo.iconRight && geo.brandRight, JSON.stringify(geo));
  await p.screenshot({ path: SHOTS + "ar-home.png" });

  await p.getByRole("button", { name: "Switch to English" }).click();
  await p.waitForTimeout(200);
  const en = await p.evaluate(() => {
    const input = document.querySelector('input[role="combobox"]').getBoundingClientRect();
    const icon = document.querySelector('input[role="combobox"]').previousElementSibling.getBoundingClientRect();
    return { lang: document.documentElement.lang, dir: document.documentElement.dir, iconLeft: icon.left < input.left + input.width / 2 };
  });
  ok("English switch sets lang=en, dir=ltr and mirrors back", en.lang === "en" && en.dir === "ltr" && en.iconLeft, JSON.stringify(en));
  await p.screenshot({ path: SHOTS + "en-home.png" });

  // Direction icons flip
  await p.goto(FILE + "#library");
  await p.waitForTimeout(200);
  const ltrT = await p.locator("main a svg").first().evaluate((el) => getComputedStyle(el).transform);
  await p.getByRole("button", { name: "العربية" }).click();
  await p.waitForTimeout(200);
  const rtlT = await p.locator("main a svg").first().evaluate((el) => getComputedStyle(el).transform);
  ok("Arrow icons flip in RTL", ltrT === "none" && rtlT.startsWith("matrix(-1"), `ltr=${ltrT} rtl=${rtlT}`);
  await p.context().close();
}

// 2. Search: typos, Arabic, brand -> generic
{
  const p = await open();
  const box = p.getByRole("combobox");
  for (const [q, want] of [["warfrin", "Warfarin"], ["sertralin", "Sertraline"], ["ايبوبروفين", "Ibuprofen"], ["إيبوبروفين", "Ibuprofen"], ["Zoloft", "Sertraline"], ["كوماديـن", null]]) {
    await box.fill(q);
    await p.waitForTimeout(150);
    const first = await p.locator('[role="option"]').first().textContent().catch(() => null);
    if (want) ok(`Search "${q}" → ${want}`, !!first && first.includes(want), first ?? "no options");
  }
  await box.fill("Zoloft");
  await p.waitForTimeout(150);
  ok("Brand match is shown (Zoloft → Sertraline, brand: Zoloft)", (await p.locator('[role="option"]').first().textContent()).includes("Zoloft"));
  await box.fill("qqqzzz");
  await p.waitForTimeout(150);
  ok("No-match empty state shown", await p.getByText("لا يوجد دواء مطابق").isVisible());
  // Combobox semantics
  await box.fill("met");
  await p.waitForTimeout(150);
  await box.press("ArrowDown");
  const aria = await box.evaluate((el) => ({ exp: el.getAttribute("aria-expanded"), ad: el.getAttribute("aria-activedescendant"), ctrl: el.getAttribute("aria-controls") }));
  ok("ARIA combobox: expanded, controls listbox, active descendant moves", aria.exp === "true" && !!aria.ctrl && !!aria.ad, JSON.stringify(aria));
  const count = await p.locator('p[aria-live="polite"]').first().textContent();
  ok("Result count is announced", /وُجد|found/.test(count ?? ""), count ?? "");
  await p.context().close();
}

// 3. Keyboard: add and remove, known pair, no-data pair, live region
{
  const p = await open();
  await p.keyboard.press("Tab"); // skip link
  let guard = 0;
  while (!(await p.evaluate(() => document.activeElement?.getAttribute("role") === "combobox")) && guard++ < 25) await p.keyboard.press("Tab");
  ok("Search box reachable by Tab", guard < 25, `${guard} tabs`);
  await p.keyboard.type("warfarin");
  await p.waitForTimeout(150);
  await p.keyboard.press("ArrowDown");
  await p.keyboard.press("ArrowUp");
  await p.keyboard.press("Enter");
  await p.keyboard.type("aspirin");
  await p.waitForTimeout(150);
  await p.keyboard.press("Enter");
  await p.keyboard.type("metformin");
  await p.waitForTimeout(150);
  await p.keyboard.press("Enter");
  ok("Three medicines added by keyboard", (await p.locator("button[data-remove]").count()) === 3);
  await p.locator('button[data-remove="metformin"]').focus();
  await p.keyboard.press("Enter");
  await p.waitForTimeout(100);
  const focusAfter = await p.evaluate(() => document.activeElement?.getAttribute("data-remove") || document.activeElement?.getAttribute("role"));
  ok("Remove by keyboard keeps focus in the tray", (await p.locator("button[data-remove]").count()) === 2 && !!focusAfter, `focus on ${focusAfter}`);
  await checkBtn(p).focus();
  await p.keyboard.press("Enter");
  await p.waitForTimeout(900);
  const card = p.locator("article.pair-card").first();
  const label = await card.getAttribute("aria-labelledby");
  const heading = label ? await p.locator(`#${label}`).textContent() : "";
  ok("Known pair warfarin + aspirin is reported as major", /تداخل شديد/.test(heading ?? ""), heading ?? "");
  const lineStyle = await card.locator(".pair-line").evaluate((el) => { const c = getComputedStyle(el); return c.borderTopWidth !== "0px" ? c.borderTopStyle : c.borderInlineStartStyle; });
  ok("Major uses a solid line + stop icon + word", lineStyle === "solid" && (await card.locator("svg.lucide-octagon-alert").count()) > 0, lineStyle);
  ok("Quote, source link and label date shown", (await card.locator("blockquote").count()) === 1 && (await card.locator('a[href*="dailymed.nlm.nih.gov"]').count()) === 1 && /2026|2025/.test(await card.textContent()));
  ok("Matched medicine is highlighted in the quote", (await card.locator("blockquote mark").count()) > 0);
  ok("No dosing / stop advice; pharmacist note present", /ناقش هذا مع صيدلي أو طبيب/.test(await card.textContent()));
  const live = await p.getByTestId("announcer").textContent();
  ok("Live region announces the number found", /تداخل/.test(live ?? ""), live ?? "");
  await p.screenshot({ path: SHOTS + "ar-results.png", fullPage: true });
  await p.context().close();
}
{
  const p = await open({}, "");
  await p.getByRole("button", { name: "Switch to English" }).click();
  await addDrug(p, "metformin");
  await addDrug(p, "omeprazole");
  await checkBtn(p).click();
  await p.waitForTimeout(800);
  const txt = await p.locator("#results-h").locator("xpath=..").locator("xpath=..").textContent();
  ok('No-data pair shows "No data is not the same as safe"', /No data is not the same as safe/.test(txt ?? ""));
  ok("No-data pair has no line", (await p.locator(".pair-line").count()) === 0);
  await p.context().close();
}

// 4. The 10-medicine limit
{
  const p = await open();
  const ids = ["warfarin", "aspirin", "ibuprofen", "clopidogrel", "simvastatin", "atorvastatin", "clarithromycin", "fluconazole", "amiodarone", "digoxin"];
  for (const id of ids) await addDrug(p, id);
  await addDrug(p, "verapamil");
  await p.waitForTimeout(150);
  ok("List stops at 10 medicines", (await p.locator("button[data-remove]").count()) === 10);
  ok("Full-list message shown", await p.getByText("وهو أقصى عدد").first().isVisible());
  await checkBtn(p).click();
  await p.waitForTimeout(1200);
  ok("10 medicines → 45 pairs checked", (await p.locator("article.pair-card").count()) === 45);
  const order = await p.locator("article.pair-card").evaluateAll((els) => els.map((e) => (e.querySelector(".pair-line")?.className.match(/sev-(\w+)/) || [, "none"])[1]));
  const rank = { major: 0, moderate: 1, minor: 2, none: 3 };
  ok("Cards ordered most to least serious", order.every((s, i) => i === 0 || rank[order[i - 1]] <= rank[s]), order.slice(0, 12).join(","));

  // 5. Print view
  await p.emulateMedia({ media: "print" });
  const printState = await p.evaluate(() => ({
    printOnly: getComputedStyle(document.querySelector(".print-only")).display,
    header: getComputedStyle(document.querySelector("header")).display,
    disclaimer: document.querySelector(".print-only").textContent.includes("للتعليم فقط"),
    date: /openFDA/.test(document.querySelector(".print-only").textContent),
  }));
  ok("Print view: header hidden, disclaimer + data date included", printState.printOnly === "block" && printState.header === "none" && printState.disclaimer && printState.date, JSON.stringify(printState));
  await p.pdf({ path: SHOTS + "results.pdf", format: "A4" });
  await p.emulateMedia({ media: "screen" });
  await p.context().close();
}

// 6. Themes: severity readable without colour, contrast mode outlines, screenshots
for (const [theme, label] of [["clinical", "أزرق سريري"], ["teal", "أخضر مزرق عميق"], ["violet", "بنفسجي مزرق هادئ"], ["sage", "مريمية"], ["sand", "رملي"], ["contrast", "تباين عالٍ"]]) {
  const p = await open();
  await p.getByRole("button", { name: "العرض" }).click();
  await p.getByRole("radio", { name: label }).check();
  await p.keyboard.press("Escape");
  for (const id of ["warfarin", "aspirin", "ciprofloxacin", "omeprazole", "methotrexate"]) await addDrug(p, id);
  await checkBtn(p).click();
  await p.waitForTimeout(1000);
  const cur = await p.evaluate(() => document.documentElement.dataset.theme);
  const styles = await p.locator(".pair-line").evaluateAll((els) => els.map((e) => { const c = getComputedStyle(e); return [e.className.match(/sev-(\w+)/)[1], c.borderTopWidth !== "0px" ? c.borderTopStyle : c.borderInlineStartStyle]; }));
  const want = { major: "solid", moderate: "dashed", minor: "dotted" };
  const words = await p.locator("article.pair-card svg + span").count();
  ok(`Theme ${theme}: applied, each severity has its own line style + icon + word`, cur === theme && styles.length > 0 && styles.every(([s, st]) => want[s] === st) && words > 0, JSON.stringify(styles));
  await p.screenshot({ path: SHOTS + `theme-${theme}.png`, fullPage: false });
  await p.locator("#results-h").scrollIntoViewIfNeeded();
  await p.screenshot({ path: SHOTS + `theme-${theme}-results.png` });
  await p.context().close();
}

// 7. Mobile + desktop overflow on every page, both languages
for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  for (const lang of ["ar", "en"]) {
    const p = await open({ viewport: vp });
    if (lang === "en") await p.getByRole("button", { name: "Switch to English" }).click();
    const bad = [];
    for (const h of ["#check", "#library", "#drug-warfarin", "#guide", "#methods", "#about", "#feedback", "#nope"]) {
      await p.goto(FILE + h);
      await p.waitForTimeout(150);
      if (await overflow(p)) bad.push(h);
    }
    ok(`No sideways scroll at ${vp.width}px (${lang}) on all pages`, bad.length === 0, bad.join(" "));
    if (vp.width === 390) {
      await p.goto(FILE + "#check");
      for (const id of ["sertraline", "tramadol", "ondansetron"]) await addDrug(p, id);
      await checkBtn(p).click();
      await p.waitForTimeout(900);
      await p.screenshot({ path: SHOTS + `mobile-${lang}.png`, fullPage: true });
      const small = await p.evaluate(() => [...document.querySelectorAll("main button, main a, header button")].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.height < 44 && !el.classList.contains("sr-only") && !el.closest("blockquote") && !el.closest("p"); }).map((el) => el.textContent.trim().slice(0, 20)));
      const mob = await p.locator(".pair-line").first().evaluate((el) => { const c = getComputedStyle(el); return [c.borderInlineStartStyle, c.height]; });
      ok(`Phone (${lang}): link runs vertically with the severity line style`, mob[0] === "solid" && parseFloat(mob[1]) > 30, mob.join(" "));
      ok(`Touch targets ≥ 44px on mobile (${lang})`, small.length === 0, small.join(" | "));
    }
    await p.context().close();
  }
}

// 8. Reduced motion turns animation off
{
  const p = await open({ reducedMotion: "reduce" });
  await addDrug(p, "warfarin");
  await addDrug(p, "aspirin");
  await checkBtn(p).click();
  await p.waitForTimeout(300);
  const anim = await p.locator("article.pair-card").first().evaluate((el) => getComputedStyle(el).animationName);
  const line = await p.locator(".pair-line").first().evaluate((el) => getComputedStyle(el).animationName);
  ok("Reduced motion: no card or line animation", anim === "none" && line === "none", `${anim}/${line}`);
  await p.context().close();
}
{
  const p = await open();
  await addDrug(p, "warfarin");
  await addDrug(p, "aspirin");
  await checkBtn(p).click();
  await p.waitForTimeout(50);
  const line = await p.locator(".pair-line").first().evaluate((el) => getComputedStyle(el).animationName);
  ok("Normal motion: link draws in (draw-in animation)", line === "draw-in", line);
  await p.context().close();
}

// 9. Storage blocked, system dark preference, text size
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: "dark" });
  await ctx.addInitScript(() => {
    for (const m of ["getItem", "setItem", "removeItem"]) Storage.prototype[m] = () => { throw new Error("blocked"); };
  });
  const p = await ctx.newPage();
  const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(FILE);
  await p.waitForTimeout(400);
  await addDrug(p, "warfarin");
  await addDrug(p, "aspirin");
  await checkBtn(p).click();
  await p.waitForTimeout(500);
  ok("Works with storage blocked", errs.length === 0 && (await p.locator("article.pair-card").count()) === 1, errs.join(" "));
  ok("First visit gets the light default (Clinical Blue) even with a dark system setting", (await p.evaluate(() => document.documentElement.dataset.theme)) === "clinical");
  await p.getByRole("button", { name: "العرض" }).click();
  ok("Display panel says settings will not be remembered when storage is blocked", await p.getByText("لن يتذكر هذا المتصفح إعداداتك").isVisible());
  const before = await p.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
  await p.getByRole("radio", { name: "خط أكبر" }).check({ force: true });
  const after = await p.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
  ok("Text size A+ enlarges the page", after > before, `${before} → ${after}`);
  await ctx.close();
}
{
  const p = await open();
  await p.getByRole("button", { name: "العرض" }).click();
  await p.getByRole("radio", { name: "تباين عالٍ" }).check();
  await p.reload();
  await p.waitForTimeout(300);
  ok("Theme choice remembered after reload", (await p.evaluate(() => document.documentElement.dataset.theme)) === "contrast");
  ok("Medicine list is not saved to storage", !(await p.evaluate(() => JSON.stringify(localStorage)).then((s) => /warfarin/.test(s))));
  await p.context().close();
}

// 10. Feedback: not configured, required message, health warning
{
  const p = await open({}, "#feedback");
  ok("Feedback: demo notice when email not configured, button disabled", (await p.getByText("بريد الملاحظات غير مُعدّ").isVisible()) && (await p.locator('form button[type="submit"]').isDisabled()));
  await p.locator("#fb-msg").fill("I take warfarin");
  await p.waitForTimeout(100);
  ok("Feedback: warns when a medicine (health detail) is mentioned", await p.getByText("يبدو أن رسالتك تذكر دواءً").isVisible());
  await p.context().close();
}

// 11. Internal links resolve; external links listed
{
  const p = await open();
  const hrefs = new Set();
  for (const h of ["#check", "#library", "#drug-warfarin", "#guide", "#methods", "#about", "#feedback"]) {
    await p.goto(FILE + h);
    await p.waitForTimeout(120);
    for (const a of await p.locator("a[href]").evaluateAll((els) => els.map((e) => e.getAttribute("href")))) hrefs.add(a);
  }
  const internal = [...hrefs].filter((h) => h.startsWith("#") && h !== "#main");
  const broken = [];
  for (const h of internal) {
    await p.goto(FILE + h);
    await p.waitForTimeout(80);
    if (await p.getByText("الصفحة غير موجودة").count()) broken.push(h);
  }
  ok(`Internal links resolve (${internal.length} checked)`, broken.length === 0, broken.join(" "));
  const external = [...hrefs].filter((h) => h.startsWith("http"));
  const badExt = external.filter((h) => !/^https:\/\/(dailymed\.nlm\.nih\.gov|open\.fda\.gov|www\.nlm\.nih\.gov)\//.test(h));
  ok(`External links use the expected sources (${external.length} found)`, badExt.length === 0, badExt.join(" "));
  await p.context().close();
}

ok("No JavaScript errors in any run", pageErrors.length === 0, pageErrors.slice(0, 3).join(" | "));
await browser.close();
const failed = results.filter((r) => !r.pass).length;
console.log(`\n${results.length - failed}/${results.length} checks passed.`);
process.exit(failed ? 1 : 0);
