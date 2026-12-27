import { averageShare, run } from "./engine.js";
import { FORMS, score } from "./items.js";
import { forest } from "./worlds.js";

const KEY = "forest-rule-v1";
const MIN_RUNS = 6;
const WEEK = 7 * 24 * 3600 * 1000;
const main = document.getElementById("main");
const percent = (x) => `${Math.round(x * 100)}%`;
const calm = matchMedia("(prefers-reduced-motion: reduce)");

// ---- State: one participant, kept in this browser only -------------------

function fresh() {
  const forced = { "#open": "open", "#read": "read" }[location.hash];
  const bits = crypto.getRandomValues(new Uint32Array(2));
  return {
    version: 1,
    id: bits[0].toString(36),
    arm: forced ?? (bits[1] % 2 ? "open" : "read"),
    armChosenByHand: Boolean(forced),
    stage: "intro",
    startedAt: null,
    finishedAt: null,
    followUpAt: null,
    secondsIn: {},
    order: {},
    answers: { before: {}, after: {}, later: {} },
    runs: [],
    guess: null,
    explanation: "",
  };
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.version === 1) return saved;
  } catch {}
  return null;
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
}

let state = load() ?? fresh();

// Time counts only while the page is visible.
let tick = Date.now();
function countTime() {
  const now = Date.now();
  if (!document.hidden) state.secondsIn[state.stage] = (state.secondsIn[state.stage] ?? 0) + (now - tick) / 1000;
  tick = now;
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    const now = Date.now();
    state.secondsIn[state.stage] = (state.secondsIn[state.stage] ?? 0) + (now - tick) / 1000;
    save();
  }
  tick = Date.now();
});

function go(stage) {
  countTime();
  state.stage = stage;
  save();
  show();
}

// ---- Drawing -------------------------------------------------------------

function colours() {
  const probe = document.createElement("i");
  main.append(probe);
  const read = (name) => {
    probe.style.color = `var(--${name})`;
    return getComputedStyle(probe).color;
  };
  const found = { tree: read("tree"), ground: read("ground"), ash: read("ash"), fire: read("fire") };
  probe.remove();
  return found;
}

/** Draw a finished run as it looked at `step`. Pass -1 for "not lit yet". */
function draw(canvas, result, step, paint = colours()) {
  const cell = 10;
  canvas.width = canvas.height = result.size * cell;
  const pen = canvas.getContext("2d");
  pen.fillStyle = paint.ground;
  pen.fillRect(0, 0, canvas.width, canvas.height);
  result.steps.forEach((at, i) => {
    if (at === -2) return;
    const x = (i % result.size) * cell;
    const y = Math.floor(i / result.size) * cell;
    pen.fillStyle = at < 0 || at > step ? paint.tree : step - at < 4 && step < result.lastStep ? paint.fire : paint.ash;
    pen.beginPath();
    pen.arc(x + cell / 2, y + cell / 2, cell * 0.44, 0, 7);
    pen.fill();
  });
}

function animate(canvas, result) {
  if (calm.matches) {
    draw(canvas, result, result.lastStep);
    return Promise.resolve();
  }
  const paint = colours();
  const length = Math.min(2600, 500 + result.lastStep * 22);
  return new Promise((resolve) => {
    const begin = performance.now();
    const frame = (now) => {
      const part = Math.min(1, (now - begin) / length);
      draw(canvas, result, Math.round(part * result.lastStep), paint);
      if (part < 1 && canvas.isConnected) requestAnimationFrame(frame);
      else resolve();
    };
    requestAnimationFrame(frame);
  });
}

/** Chart of share burned against density. Marks come from code, never from users. */
function chart({ runs = [], curve = [], label }) {
  const W = 480;
  const H = 300;
  const x = (d) => 44 + d * (W - 60);
  const y = (s) => 12 + (1 - s) * (H - 62);
  const grid = [0, 0.5, 1]
    .map((s) => `<line x1="44" x2="${W - 16}" y1="${y(s)}" y2="${y(s)}" stroke="var(--line)" stroke-width="1"/><text x="38" y="${y(s) + 5}" text-anchor="end">${percent(s)}</text>`)
    .join("");
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((d) => `<text x="${x(d)}" y="${H - 28}" text-anchor="middle">${percent(d)}</text>`).join("");
  const line = curve.length
    ? `<polyline fill="none" stroke="var(--fire)" stroke-width="3" points="${curve.map(([d, s]) => `${x(d)},${y(s)}`).join(" ")}"/>`
    : "";
  const dots = runs
    .map((r) => `<line x1="${x(r.density)}" x2="${x(r.density)}" y1="${y(r.predicted)}" y2="${y(r.actual)}" stroke="var(--soft)" stroke-dasharray="3 3"/><circle cx="${x(r.density)}" cy="${y(r.predicted)}" r="5" fill="var(--bg)" stroke="var(--ink)" stroke-width="2"/><circle cx="${x(r.density)}" cy="${y(r.actual)}" r="6" fill="var(--fire)"/>`)
    .join("");
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">${grid}${ticks}<text x="${x(0.5)}" y="${H - 6}" text-anchor="middle">Share of plots with a tree</text>${line}${dots}</svg>`;
}

const CURVE = Array.from({ length: 41 }, (_, i) => i / 40).map((d) => [d, averageShare(forest, d, 20)]);

const EXPLANATION = `
<p>Fire here passes only from a tree to a tree directly beside it. Nothing else happens, and no tree knows how full the forest is.</p>
<p>When few plots hold trees, the trees sit in small separate clumps. A fire burns its clump, meets a gap and dies. Adding trees makes the clumps bigger, but they still don't touch, so little seems to change.</p>
<p>At about 59% full, the clumps join into one connected mass that crosses the forest. A few more trees now decide whether the fire can travel almost everywhere. That is why going from 50% to 65% takes the damage from about 10% of the trees to about 90%.</p>
<p>The sudden change is not inside any tree. It comes from how the trees connect as a whole. It also needs those connections: if every tree caught fire by itself, by chance, the damage would rise evenly with no sudden change.</p>`;

// ---- Stages --------------------------------------------------------------

const $ = (selector) => main.querySelector(selector);

function intro() {
  main.innerHTML = `
    <div class="split">
      <div>
        <h1>What decides how far a fire spreads?</h1>
        <p>You'll answer three questions, spend about eight minutes learning one idea, then answer six new questions without help. After a week, five more show what stayed.</p>
        <p>Chance decides whether you learn by experimenting or by reading. Both groups get the same tests.</p>
        <p class="soft small">Please don't use AI or notes. Your answers stay in this browser unless you copy them yourself, and no name is asked for.</p>
        <div class="row"><button class="main" id="start">Start the questions</button></div>
      </div>
      <canvas id="view" role="img" aria-label="A forest seen from above with a fire spreading from the left edge"></canvas>
    </div>`;
  const picture = run(forest, 0.6, 11);
  draw($("#view"), picture, Math.round(picture.lastStep * 0.45));
  $("#start").onclick = () => {
    state.startedAt = new Date().toISOString();
    go("before");
  };
}

function shuffled(count) {
  const list = [...Array(count).keys()];
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function questions(form, then) {
  const items = FORMS[form];
  const index = items.findIndex((item) => !(item.id in state.answers[form]));
  if (index < 0) return then();
  const item = items[index];
  // The shown order is random but kept, so a reload shows the same page.
  const order = (state.order[item.id] ??= shuffled(item.options.length));
  save();
  main.innerHTML = `
    <form class="narrow">
      <p class="soft">Question ${index + 1} of ${items.length}</p>
      <fieldset><legend>${item.text}</legend>
        ${order.map((i) => `<label class="choice"><input type="radio" name="choice" id="choice-${i}" value="${i}" required><span>${item.options[i].text}</span></label>`).join("")}
      </fieldset>
      <fieldset><legend>How sure are you?</legend><div class="sure">
        ${[["guess", "Guessing"], ["fair", "Fairly sure"], ["certain", "Certain"]].map(([v, t]) => `<label class="choice"><input type="radio" name="sure" id="sure-${v}" value="${v}" required><span>${t}</span></label>`).join("")}
      </div></fieldset>
      <button class="main">Save answer</button>
    </form>`;
  $("form").onsubmit = (event) => {
    event.preventDefault();
    const data = new FormData(event.target);
    state.answers[form][item.id] = { choice: Number(data.get("choice")), sure: data.get("sure") };
    countTime();
    save();
    show();
  };
}

function openLesson() {
  const last = state.runs.at(-1);
  let density = last?.density ?? 0.4;
  let seed = crypto.getRandomValues(new Uint32Array(1))[0];
  let waiting = run(forest, density, seed);

  main.innerHTML = `
    <h2>Find the rule by burning forests</h2>
    <p>Fire starts on the left edge and passes only to trees directly beside it. Choose how full the forest is, predict the damage, then light it. Every forest is planted at random.</p>
    <div class="split">
      <canvas id="view" role="img" aria-label="The forest seen from above"></canvas>
      <div>
        <div class="panel">
          <label class="slider"><span>Plots with a tree <b id="density-out"></b></span><input type="range" id="density" min="0.1" max="0.95" step="0.01"></label>
          <label class="slider"><span>I predict this many trees burn <b id="predicted-out"></b></span><input type="range" id="predicted" min="0" max="1" step="0.01" value="0.5"></label>
          <button class="main" id="light">Light the fire</button>
          <p class="verdict" id="verdict" aria-live="polite">Move both sliders, then light it.</p>
        </div>
        <div id="chart" style="margin-top:20px"></div>
        <p class="small soft">Open circles are your predictions. Filled ones are what burned.</p>
        <div id="finish"></div>
      </div>
    </div>`;

  const densityInput = $("#density");
  const predicted = $("#predicted");
  const light = $("#light");
  densityInput.value = density;

  const labels = () => {
    $("#density-out").textContent = percent(densityInput.value);
    $("#predicted-out").textContent = percent(predicted.value);
  };
  const replant = () => {
    density = Number(densityInput.value);
    waiting = run(forest, density, seed);
    draw($("#view"), waiting, -1);
    labels();
  };
  const progress = () => {
    $("#chart").innerHTML = chart({ runs: state.runs, label: `Your ${state.runs.length} runs: predicted and actual damage by tree density` });
    const left = MIN_RUNS - state.runs.length;
    if (left > 0) {
      $("#finish").innerHTML = `<p>Try at least ${left} more ${left === 1 ? "forest" : "forests"}. Look for where your predictions go most wrong.</p>`;
      return;
    }
    if ($("#guess")) return;
    $("#finish").innerHTML = `
      <label class="slider"><span>Damage jumps when the forest is about this full <b id="guess-out">50%</b></span><input type="range" id="guess" min="0" max="1" step="0.01" value="0.5"></label>
      <p class="small soft">Keep burning forests until you're happy with this.</p>
      <button class="main" id="done">This is my answer</button>`;
    $("#guess").oninput = (event) => ($("#guess-out").textContent = percent(event.target.value));
    $("#done").onclick = () => {
      state.guess = Number($("#guess").value);
      go("explain");
    };
  };

  densityInput.oninput = replant;
  predicted.oninput = labels;
  light.onclick = async () => {
    light.disabled = densityInput.disabled = predicted.disabled = true;
    const guess = Number(predicted.value);
    const result = waiting;
    state.runs.push({ density, predicted: guess, actual: result.share, seed });
    save();
    await animate($("#view"), result);
    if (!light.isConnected) return;
    const miss = Math.round(Math.abs(guess - result.share) * 100);
    $("#verdict").innerHTML = `<b>${percent(result.share)} of the trees burned.</b> You predicted ${percent(guess)}, so you were ${miss} ${miss === 1 ? "point" : "points"} off.`;
    seed = crypto.getRandomValues(new Uint32Array(1))[0];
    waiting = run(forest, density, seed);
    light.disabled = densityInput.disabled = predicted.disabled = false;
    progress();
  };

  replant();
  progress();
}

function readLesson() {
  main.innerHTML = `
    <div class="narrow">
      <h2>Why a forest fire suddenly gets big</h2>
      <p>Picture a forest as a grid of plots, some with a tree and some empty, planted at random. A fire starts on the left edge.</p>
      ${EXPLANATION}
      <div class="stills">${[0.5, 0.6, 0.7].map((d) => `<figure><canvas data-density="${d}" role="img" aria-label="Forest ${percent(d)} full after the fire"></canvas><figcaption>${percent(d)} full</figcaption></figure>`).join("")}</div>
      <p class="small soft">Dark trees burned. Green trees survived.</p>
      <div class="panel">${chart({ curve: CURVE, label: "Share of trees burned by how full the forest is. It stays low until about 50 percent, then climbs steeply around 59 percent to nearly everything by 70 percent." })}<p class="small" style="margin:10px 0 0">Average share of trees burned, over 20 forests at each level.</p></div>
      <p style="margin-top:20px">Take as long as you like. You won't be able to come back to this page.</p>
      <button class="main" id="done">I understand it</button>
    </div>`;
  for (const canvas of main.querySelectorAll("canvas")) {
    const result = run(forest, Number(canvas.dataset.density), 5);
    draw(canvas, result, result.lastStep);
  }
  $("#done").onclick = () => go("explain");
}

function explain() {
  main.innerHTML = `
    <form class="narrow">
      <h2>Explain it to a friend</h2>
      <label for="explanation"><p>In your own words: why does the damage change the way it does as a forest fills up? Where does that change come from?</p></label>
      <textarea id="explanation" required minlength="40"></textarea>
      <p class="small soft">Two or three sentences are enough.</p>
      <button class="main">Save my explanation</button>
    </form>`;
  const box = $("#explanation");
  box.value = state.explanation;
  box.oninput = () => {
    state.explanation = box.value;
    save();
  };
  $("form").onsubmit = (event) => {
    event.preventDefault();
    // Readers have already seen the explanation. Experimenters see it now, after trying.
    go(state.arm === "open" ? "reveal" : "after");
  };
}

function reveal() {
  main.innerHTML = `
    <div class="split">
      <div>
        <h2>The rule you were looking for</h2>
        <p>You placed the jump at ${percent(state.guess)}. On average it sits near 59%.</p>
        ${EXPLANATION}
        <button class="main" id="done">Go to the last questions</button>
      </div>
      <div class="panel">${chart({ curve: CURVE, runs: state.runs, label: "Your runs over the average curve, which climbs steeply around 59 percent" })}<p class="small" style="margin:10px 0 0">The line is the average over many forests. Open circles are your predictions and filled ones are your fires.</p></div>
    </div>`;
  $("#done").onclick = () => go("after");
}

function report() {
  const scores = { before: score("before", state.answers.before), after: score("after", state.answers.after) };
  if (state.followUpAt) scores.later = score("later", state.answers.later);
  const { stage, order, ...kept } = state;
  return { ...kept, secondsIn: Object.fromEntries(Object.entries(state.secondsIn).map(([k, v]) => [k, Math.round(v)])), scores };
}

function done() {
  const { scores } = report();
  const due = new Date(Date.parse(state.finishedAt) + WEEK);
  const ready = Date.now() >= due.getTime();
  const box = (s, name) => `<div><b>${s ? `${s.right}/${s.total}` : "–"}</b>${name}</div>`;
  main.innerHTML = `
    <div class="narrow">
      <h2>${state.followUpAt ? "That's everything. Thank you." : "Done for today"}</h2>
      <p>You learned by ${state.arm === "open" ? "experimenting" : "reading"}. These are your right answers.</p>
      <div class="scores">${box(scores.before, "Before")}${box(scores.after, "After, new situations")}${box(scores.later, "A week later")}</div>
      ${state.followUpAt ? "" : `<p>Come back to this page in this browser on ${due.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })} for the last five questions. They matter most, because they show what stayed.</p>`}
      <div class="row">
        ${state.followUpAt ? "" : `<button class="${ready ? "main" : ""}" id="later">${ready ? "Answer the last five" : "Answer them early"}</button>`}
        <button class="${ready && !state.followUpAt ? "" : "main"}" id="copy">Copy my results</button>
        <button id="reset">Start again as someone new</button>
      </div>
      <p class="small soft" id="note" aria-live="polite">Send the copied text to whoever invited you. It holds your answers, your runs and your explanation.</p>
      <textarea id="raw" readonly hidden aria-label="Your results"></textarea>
    </div>`;
  if (!state.followUpAt) $("#later").onclick = () => go("later");
  $("#copy").onclick = async () => {
    const text = JSON.stringify(report());
    try {
      await navigator.clipboard.writeText(text);
      $("#note").textContent = "Copied.";
    } catch {
      $("#raw").hidden = false;
      $("#raw").value = text;
      $("#raw").select();
      $("#note").textContent = "Copying was blocked, so select the text below instead.";
    }
  };
  let sure = false;
  $("#reset").onclick = (event) => {
    if (!sure) {
      sure = true;
      event.target.textContent = "Erase these results and restart?";
      return;
    }
    state = fresh();
    tick = Date.now();
    save();
    show();
  };
}

const STAGES = {
  intro,
  before: () => questions("before", () => go("lesson")),
  lesson: () => (state.arm === "open" ? openLesson() : readLesson()),
  explain,
  reveal,
  after: () =>
    questions("after", () => {
      state.finishedAt = new Date().toISOString();
      go("done");
    }),
  done,
  later: () =>
    questions("later", () => {
      state.followUpAt = new Date().toISOString();
      go("done");
    }),
};

function show() {
  STAGES[state.stage]();
  scrollTo(0, 0);
  main.focus({ preventScroll: true });
}

show();
