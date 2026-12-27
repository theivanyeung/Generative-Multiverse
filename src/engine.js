// The kernel. It computes every outcome in ordinary code, so a world can never
// contradict itself. A world is plain data (see worlds.js): an author, human or
// AI, may write the data but never decides what happens in a run.

const NEIGHBOURS = {
  4: [[1, 0], [-1, 0], [0, 1], [0, -1]],
  8: [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]],
};

/** Small seeded random generator (mulberry32), so any run can be replayed. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Returns a list of problems. An empty list means the world can be run. */
export function validateWorld(world) {
  const problems = [];
  if (!world || typeof world !== "object") return ["world must be an object"];
  if (typeof world.id !== "string" || !world.id) problems.push("id must be a non-empty string");
  if (!Number.isInteger(world.size) || world.size < 5 || world.size > 200)
    problems.push("size must be a whole number from 5 to 200");
  if (!NEIGHBOURS[world.neighbours]) problems.push("neighbours must be 4 or 8");
  return problems;
}

/**
 * Fill a square grid at random, start a spread along the left edge, and let it
 * pass between occupied neighbouring cells until nothing new is reached.
 *
 * `steps[i]` is the step at which cell i was reached, 0 for the left edge, -1
 * for an occupied cell never reached and -2 for an empty cell.
 */
export function run(world, density, seed) {
  const problems = validateWorld(world);
  if (problems.length) throw new Error(`Invalid world: ${problems.join("; ")}`);
  if (!(density >= 0 && density <= 1)) throw new Error("density must be from 0 to 1");

  const { size, neighbours } = world;
  const random = rng(seed);
  const steps = new Int32Array(size * size);
  let occupied = 0;
  for (let i = 0; i < steps.length; i++) {
    const filled = random() < density;
    steps[i] = filled ? -1 : -2;
    if (filled) occupied++;
  }

  let front = [];
  for (let y = 0; y < size; y++) {
    const i = y * size;
    if (steps[i] === -1) {
      steps[i] = 0;
      front.push(i);
    }
  }

  let reached = front.length;
  let lastStep = 0;
  while (front.length) {
    const next = [];
    for (const i of front) {
      const x = i % size;
      const y = (i - x) / size;
      for (const [dx, dy] of NEIGHBOURS[neighbours]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
        const j = ny * size + nx;
        if (steps[j] !== -1) continue;
        steps[j] = lastStep + 1;
        next.push(j);
      }
    }
    if (next.length) lastStep++;
    reached += next.length;
    front = next;
  }

  return { size, steps, occupied, reached, lastStep, share: occupied ? reached / occupied : 0 };
}

/** Average share reached over many random grids. */
export function averageShare(world, density, runs = 60, seed = 1) {
  let total = 0;
  for (let k = 0; k < runs; k++) total += run(world, density, seed + k * 7919).share;
  return total / runs;
}

/** The density at which the average share reached first passes one half. */
export function tippingPoint(world, runs = 60) {
  let low = 0;
  let high = 1;
  while (high - low > 0.005) {
    const middle = (low + high) / 2;
    if (averageShare(world, middle, runs) < 0.5) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}
