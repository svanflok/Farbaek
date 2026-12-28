// Photographs a page one screenful at a time, scrolled as a person scrolls it, so motion tied to scrolling is where they would see it.
//   node walk.mjs <folder/name> 1440x900[@2] [--route=/] [--dark] [--reduce] [--nojs] [--from=n] [--to=n]
// BASE is the address of a running build (http://localhost:3000 unless said). Run it from the repo root.
import { chromium } from "playwright-core";
const CHROME = process.env.CHROME ?? "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe";
const BASE = process.env.BASE ?? "http://localhost:3000";
const [name, size, ...flags] = process.argv.slice(2); const get = (k, d) => (flags.find((f) => f.startsWith(`--${k}=`)) ?? `=${d}`).split("=")[1];
const [wh, dpr = "1"] = size.split("@"); const [width, height] = wh.split("x").map(Number); const phone = width < 1024;
const b = await chromium.launch({ executablePath: CHROME, args: ["--hide-scrollbars"] });
const ctx = await b.newContext({ viewport: { width, height }, deviceScaleFactor: +dpr, isMobile: phone, hasTouch: phone, javaScriptEnabled: !flags.includes("--nojs"), reducedMotion: flags.includes("--reduce") ? "reduce" : "no-preference" });
if (flags.includes("--dark")) await ctx.addCookies([{ name: "fb_theme", value: "dark", url: BASE }]);
if (!flags.includes("--nojs")) await ctx.addInitScript(() => { try { localStorage.setItem("farbaek-analytics", JSON.stringify({ v: 1, choice: "declined", at: Date.now() })); } catch {} });
const p = await ctx.newPage(); p.on("pageerror", (e) => console.log("pageerror", e.message.slice(0, 300))); p.on("console", (m) => ["error", "warning"].includes(m.type()) && console.log(m.type(), m.text().slice(0, 300)));
await p.goto(BASE + get("route", "/"), { waitUntil: "load", timeout: 90000 });
if (!flags.includes("--nojs")) { await p.addStyleTag({ content: "nextjs-portal,section[aria-label=Cookies]{display:none!important}" }); }
await p.waitForTimeout(1500); const step = height - 80; let y = step * +get("from", 0), i = +get("from", 0); const to = +get("to", 99);
for (; i <= to; i++, y += step) { await p.mouse.move(2, 2); if (flags.includes("--nojs")) { if (i > 0) await p.mouse.wheel(0, i === +get("from", 0) ? y : step); } else await p.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), y); await p.waitForTimeout(700); await p.screenshot({ path: `${name}-${String(i).padStart(2, "0")}.png` }); const H = flags.includes("--nojs") ? 99999 : await p.evaluate(() => document.documentElement.scrollHeight); if (y + height >= H) { console.log("height", H, "screens", i + 1); break; } }
await b.close();
