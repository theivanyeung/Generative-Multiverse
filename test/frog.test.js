import { test } from "node:test";
import assert from "node:assert/strict";
import { load } from "./load.js";

const L = load("frog", ["CASES", "isRight", "allSettings", "SAYS", "bitsOf", "cell", "ruleOf", "turn",
  "fateOf", "ENOUGH", "TOOMUCH", "SURE", "OFFMAP", "keyOf", "pickFive", "WALKER", "COLS", "CELLS"]);
const WIRE = [-1, 0, 1], NEED = [1, 2, 3];

test("one neuron manages at most 3 of the 4 cases", () => {
  const all = L.allSettings();
  assert.equal(all.length, 27);
  assert.equal(Math.max(...all), 3);
});

test("the first level can be won with one neuron", () => {
  assert.ok(NEED.some(nT => WIRE.some(LT => WIRE.some(RT =>
    L.CASES.slice(0, 3).every(c => L.isRight({ LT, RT, nT }, c, false))))));
});

test("exactly 4 of the 19,683 three-neuron brains work", () => {
  let total = 0, wins = 0;
  for (const LA of WIRE) for (const RA of WIRE) for (const LB of WIRE) for (const RB of WIRE)
    for (const AT of WIRE) for (const BT of WIRE) for (const nA of NEED) for (const nB of NEED) for (const nT of NEED) {
      total++;
      const w = { LA, RA, LB, RB, AT, BT, nA, nB, nT };
      if (!L.CASES.every(c => L.isRight(w, c, true))) continue;
      wins++;
      for (const n of ["A", "B"]) assert.ok(L.SAYS[L.bitsOf(w, n)], "every winning neuron has words");
    }
  assert.deepEqual([wins, total], [4, 19683]);
});

test("level 3 starts unsolved and its shown answer is right", () => {
  const works = w => L.CASES.every(c => L.isRight(w, c, true));
  assert.ok(!works({ LA: 1, RA: 1, LB: 1, RB: 1, AT: 0, BT: 0, nA: 1, nB: 1, nT: 1 }));
  assert.ok(works({ LA: 1, RA: 1, LB: 1, RB: 1, AT: 1, BT: -1, nA: 1, nB: 2, nT: 1 }));
});

test("enough 2.5 and too much 4 is the Game of Life", () => {
  for (let n = 0; n <= 8; n++) for (const self of [0, 1])
    assert.equal(L.cell(n + self / 2, 2.5, 4), n === 3 || (self && n === 2) ? 1 : 0);
});

test("ponds in the exam end the same way from at least 57 of 60 other starts", () => {
  for (const end in L.SURE) for (const [e, m] of L.SURE[end]) {
    assert.equal(L.fateOf(e, m).end, end, `${e}/${m}`);
    let same = 0;
    for (let s = 1; s <= 60; s++) if (L.fateOf(e, m, s * 104729).end === end) same++;
    assert.ok(same >= 57, `${e}/${m} ${end} ${same}/60`);
  }
});

test("the exam always has five different ponds the player hasn't tried", () => {
  const pool = L.TOOMUCH.flatMap(m => L.ENOUGH.filter(e => m > e).map(e => [e, m]));
  for (let i = 0; i < 3000; i++) {
    const tried = {};
    for (const [e, m] of [...pool].sort(() => Math.random() - 0.5).slice(0, i % 31)) tried[L.keyOf(e, m)] = 1;
    const five = L.pickFive(tried);
    assert.equal(new Set(five.map(x => x.join())).size, 5);
    assert.ok(five.every(([e, m]) => !(L.keyOf(e, m) in tried)));
  }
});

test("pure guessing gets 4 of 5 ponds less than 5% of the time", () => {
  const p = 5 * (1 / 3) ** 4 * (2 / 3) + (1 / 3) ** 5;
  assert.ok(p < 0.05, String(p));
});

// A shortcut that needs no understanding: always give the same answer.
test("always giving the same answer passes the exam less than 5% of the time", () => {
  const rounds = 4000, ends = {};
  for (const [e, m] of [...Object.values(L.SURE).flat(), ...L.OFFMAP]) ends[L.keyOf(e, m)] = L.fateOf(e, m).end;
  for (const say of ["dies", "lives", "boils"]) {
    let passed = 0;
    for (let i = 0; i < rounds; i++)
      if (L.pickFive({}).filter(([e, m]) => ends[L.keyOf(e, m)] === say).length >= 4) passed++;
    assert.ok(passed / rounds < 0.05, `${say} passes ${(100 * passed / rounds).toFixed(1)}%`);
  }
});

test("a walker walks: four rounds later it is one step down and right", () => {
  let g = new Uint8Array(L.CELLS), n = new Uint8Array(L.CELLS);
  const rule = L.ruleOf(2.5, 4);
  for (const [i, j] of L.WALKER) g[(5 + j) * L.COLS + 5 + i] = 1;
  for (let k = 0; k < 4; k++) { L.turn(g, n, rule); [g, n] = [n, g]; }
  for (const [i, j] of L.WALKER) assert.equal(g[(6 + j) * L.COLS + 6 + i], 1);
  assert.equal(g.reduce((a, b) => a + b, 0), 5);
});
