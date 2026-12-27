import assert from "node:assert/strict";
import test from "node:test";
import { FORMS, score } from "../src/items.js";

const all = Object.values(FORMS).flat();

test("ids are unique and every answer points at an option", () => {
  assert.equal(new Set(all.map((item) => item.id)).size, all.length);
  for (const item of all) assert.ok(item.options[item.answer], item.id);
});

test("no question gives away the lesson's surface", () => {
  for (const item of all) {
    const words = [item.text, ...item.options.map((option) => option.text)].join(" ");
    assert.doesNotMatch(words, /forest|fire|burn|tipping|threshold/i, item.id);
  }
});

for (const item of all.filter((i) => i.truth)) {
  test(`${item.id}: the simulated value fits the marked answer and no other`, () => {
    const value = item.truth();
    const fits = item.options.flatMap((option, i) => (value >= option.low && value < option.high ? [i] : []));
    assert.deepEqual(fits, [item.answer], `simulated ${value.toFixed(1)}`);
  });
}

for (const item of all.filter((i) => i.best)) {
  test(`${item.id}: the marked answer wins by a clear margin`, () => {
    const values = item.best();
    const rivals = values.filter((_, i) => i !== item.answer);
    assert.ok(values[item.answer] > Math.max(...rivals) + 20, values.map((v) => v.toFixed(1)).join(", "));
  });
}

test("each form mixes in a question where there is no sudden change", () => {
  for (const form of Object.values(FORMS)) assert.ok(form.some((item) => item.kind === "independent"));
});

test("scoring counts right answers and confident mistakes", () => {
  const answers = Object.fromEntries(FORMS.before.map((i) => [i.id, { choice: i.answer, sure: "certain" }]));
  assert.equal(score("before", answers).right, 3);
  answers.umbrellas = { choice: 3, sure: "certain" };
  assert.deepEqual(score("before", answers), {
    right: 2,
    total: 3,
    sureAndWrong: 1,
    byKind: { threshold: { right: 2, total: 2 }, independent: { right: 0, total: 1 } },
  });
  assert.equal(score("after", {}).right, 0);
});
