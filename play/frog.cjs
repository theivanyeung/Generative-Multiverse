// Plays Feed the frog from start to finish, including the mistakes the game is built around.
module.exports = async (page, check) => {
  const tap = async (...ids) => { for (const id of ids) await page.click("#" + id); };
  const shown = (selector) => page.waitForSelector(`${selector}:not([hidden])`, { timeout: 15000 });
  await check("start");
  await tap("LT", "test"); await page.waitForTimeout(4200);
  await tap("RT", "nT", "nT", "test"); await shown("#to2"); await check("one-neuron-won");
  await tap("to2", "test"); await page.waitForTimeout(5300); await check("stork");
  await tap("cant"); await page.waitForTimeout(1800); await check("one-is-not-enough");
  await tap("to3", "nB", "AT", "BT", "BT", "test"); await shown("#to4"); await check("three-neurons-won");
  await tap("to4"); await page.click('[data-k="2.5/4"]'); await shown('[data-win="4"]'); await check("pond-lives");
  await tap("to5");
  for (let k = 0; k < 5; k++) {
    const say = await page.evaluate(() => {
      const [, e, m] = document.querySelector("#rule").textContent.match(/at least ([\d.]*\d) and less than ([\d.]*\d)/).map(Number);
      return e <= 2 || (e === 2.5 && m >= 4.5) || (e === 3 && m >= 5) ? "boils"
        : (e === 2.5 && m === 4) || (e === 3 && m === 4.5) ? "lives" : "dies";
    });
    await page.click(`[data-say=${say}]`); await shown("#nextrow"); await tap("next");
  }
  await page.waitForTimeout(1500); await check("end");
  return "finished with " + (await page.textContent("#score"));
};
