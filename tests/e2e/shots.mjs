import { chromium, serve, setupStubs } from "./harness.mjs"; import fs from "node:fs";
const srv = await serve(); const b = await chromium.launch(); fs.mkdirSync("/tmp/shots", { recursive: true });
for (const [name, vp] of [["d", { width: 1280, height: 860 }], ["m", { width: 390, height: 780 }]]) {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: name === "m" }); await setupStubs(ctx); const page = await ctx.newPage();
  await page.goto(srv.url); await page.waitForSelector("#view h1"); await page.waitForTimeout(500);
  const shot = async n => { await page.waitForTimeout(250); await page.screenshot({ path: `/tmp/shots/${name}-${n}.png` }); };
  await shot("dashboard");
  await page.goto(srv.url + "#scanner"); await page.waitForSelector("#stage"); await shot("scanner-idle");
  await page.setInputFiles("#file", "fixtures/apple.jpg"); await page.waitForSelector(".stage img.preview"); await page.click("#b-scan"); await page.waitForSelector(".specimen"); await shot("scanner-result");
  await page.evaluate(() => window.scrollTo(0, 700)); await shot("scanner-result2");
  await page.goto(srv.url + "#encyclopedia"); await shot("encyclopedia");
  await page.goto(srv.url + "#encyclopedia/pomegranate"); await shot("detail");
  await page.click("#t-growing"); await shot("growing");
  await page.goto(srv.url + "#nutrition"); await page.waitForSelector("#nu-table"); await shot("nutrition");
  await page.goto(srv.url + "#food-safety"); await shot("safety");
  await page.goto(srv.url + "#assistant"); await shot("assistant");
  await ctx.close();
}
await b.close(); srv.close(); console.log(fs.readdirSync("/tmp/shots").join(" "));
