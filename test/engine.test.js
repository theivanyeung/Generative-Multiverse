import assert from "node:assert/strict";
import test from "node:test";
import { averageShare, run, tippingPoint, validateWorld } from "../src/engine.js";
import { diagonal, forest } from "../src/worlds.js";

test("the same seed replays the same run", () => {
  assert.deepEqual(run(forest, 0.6, 42), run(forest, 0.6, 42));
});

test("a full grid is swept in a straight line and an empty one is not", () => {
  const full = run(forest, 1, 1);
  assert.equal(full.share, 1);
  assert.equal(full.lastStep, forest.size - 1);
  assert.equal(run(forest, 0, 1).share, 0);
});

test("spread only ever passes between occupied neighbours, one step at a time", () => {
  const { size, steps } = run(forest, 0.62, 7);
  for (let i = 0; i < steps.length; i++) {
    if (steps[i] <= 0) continue;
    const x = i % size;
    const before = [x > 0 ? i - 1 : -1, x < size - 1 ? i + 1 : -1, i - size, i + size]
      .filter((j) => j >= 0 && j < steps.length)
      .map((j) => steps[j])
      .filter((s) => s >= 0);
    assert.equal(Math.min(...before), steps[i] - 1);
  }
});

test("no occupied cell beside a reached one is left out", () => {
  const { size, steps } = run(forest, 0.55, 3);
  for (let i = 0; i < steps.length; i++) {
    if (steps[i] < 0) continue;
    if (i % size < size - 1) assert.notEqual(steps[i + 1], -1);
    if (i + size < steps.length) assert.notEqual(steps[i + size], -1);
  }
});

test("tipping points match the known site percolation thresholds", () => {
  // 0.593 for four neighbours and 0.407 for eight, on an endless grid.
  assert.ok(Math.abs(tippingPoint(forest) - 0.593) < 0.02);
  assert.ok(Math.abs(tippingPoint(diagonal) - 0.407) < 0.02);
});

test("the change is sharp: 15 points of density move the spread by over 60", () => {
  assert.ok(averageShare(forest, 0.65) - averageShare(forest, 0.5) > 0.6);
});

test("bad worlds are refused", () => {
  assert.deepEqual(validateWorld(forest), []);
  assert.ok(validateWorld(null).length);
  assert.ok(validateWorld({ id: "", size: 3, neighbours: 5 }).length === 3);
  assert.throws(() => run({ ...forest, neighbours: 6 }, 0.5, 1), /neighbours/);
  assert.throws(() => run(forest, 2, 1), /density/);
});
