import { chromium, serve, setupStubs } from "./harness.mjs";
const srv = await serve(); const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
await setupStubs(ctx); const page = await ctx.newPage();
const errors = []; page.on("console", m => { if (m.type() === "error") errors.push("console: " + m.text()); }); page.on("pageerror", e => errors.push("pageerror: " + e.message)); page.on("requestfailed", r => errors.push("reqfailed: " + r.url()));
await page.goto(srv.url); await page.waitForSelector("#view h1"); await page.waitForTimeout(600);
for (const r of ["dashboard", "scanner", "assistant", "encyclopedia", "encyclopedia/guava", "nutrition", "food-safety", "live-updates", "history", "settings", "about"]) {
  await page.goto(srv.url + "#" + r); await page.waitForTimeout(350);
  const h = await page.locator("#view h1").first().textContent().catch(() => "NO H1"); console.log(r.padEnd(22), "->", h);
}
console.log("ERRORS:", errors.length ? errors : "none");
await b.close(); srv.close();
