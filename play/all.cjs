// Plays every world like a person would, on a phone and a desktop, and saves pictures in shots/.
const { chromium } = require("playwright");
const { mkdirSync, rmSync } = require("node:fs");
const path = require("node:path");

const WORLDS = ["frog"];
const SCREENS = [
  ["phone", { viewport: { width: 390, height: 844 }, colorScheme: "light" }],
  ["wide", { viewport: { width: 1000, height: 760 }, colorScheme: "dark" }],
];
const root = path.join(__dirname, "..");

(async () => {
  const shots = path.join(root, "shots");
  rmSync(shots, { recursive: true, force: true });
  mkdirSync(shots);
  const browser = await chromium.launch();
  const problems = [];
  const jobs = WORLDS.flatMap(world => SCREENS.map(([screen, options]) => ({ world, screen, options })));
  const playOne = async ({ world, screen, options }) => {
    const name = `${world}-${screen}`;
    const context = await browser.newContext(options);
    const page = await context.newPage();
    page.on("pageerror", e => problems.push(`${name}: ${e.message}`));
    await page.goto("file://" + path.join(root, "worlds", world, "index.html"));
    let n = 0;
    const check = async label => {
      await page.screenshot({ path: path.join(shots, `${name}-${String(++n).padStart(2, "0")}-${label}.png`), fullPage: true });
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (over > 0) problems.push(`${name}: ${label} scrolls sideways by ${over}px`);
      const small = await page.evaluate(() => [...document.querySelectorAll("button,summary")]
        .filter(e => e.offsetParent && e.getBoundingClientRect().height < 43.5).map(e => e.id || e.textContent.trim().slice(0, 30)));
      if (small.length) problems.push(`${name}: ${label} has small buttons: ${small.join(", ")}`);
    };
    try {
      console.log(`${name}: ${await require(`./${world}.cjs`)(page, check)}`);
    } catch (e) {
      problems.push(`${name}: ${e.message}`);
    }
    await context.close();
  };
  // Four at a time: most of the time goes into waiting for animations.
  await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) await playOne(jobs.shift()); }));
  await browser.close();
  console.log(problems.length ? "PROBLEMS\n" + problems.join("\n") : "no problems");
  process.exit(problems.length ? 1 : 0);
})();
