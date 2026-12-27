// Questions that test transfer. None of them mentions a forest or a fire, so
// remembering the lesson's surface is not enough to answer them.
//
// Wherever an answer is a quantity, `truth` computes it with the engine and
// each option carries the range it claims. The tests check that the truth lands
// in the option marked `answer` and in no other. Two "independent" questions
// have no tipping point at all: they catch people who learned to say "tipping
// point" to everything.
import { averageShare } from "./engine.js";
import { diagonal, forest } from "./worlds.js";

const reach = (density) => 100 * averageShare(forest, density);
const change = (from, to) => Math.abs(reach(to) - reach(from));

const o = (text, low, high) => ({ text, low, high });

export const FORMS = {
  before: [
    {
      id: "phones-level",
      kind: "threshold",
      text: "A huge square is marked out in a grid. 45% of the spots, chosen at random, hold a person whose phone passes any message to the phones directly in front, behind, left and right. A message enters along one side. About what share of the phones does it reach?",
      options: [o("Under 15%", 0, 15), o("About 45%", 35, 55), o("About 70%", 60, 80), o("Nearly all of them", 90, 101)],
      answer: 0,
      truth: () => reach(0.45),
    },
    {
      id: "phones-change",
      kind: "threshold",
      text: "In the same square, more people arrive, so that 65% of the spots are filled instead of 50%. What happens to the share of phones the message reaches?",
      options: [o("It barely changes", 0, 5), o("It rises by about 15 points", 10, 20), o("It rises by about 30 points", 25, 35), o("It rises by more than 60 points", 60, 101)],
      answer: 3,
      truth: () => change(0.5, 0.65),
    },
    {
      id: "umbrellas",
      kind: "independent",
      text: "Each of 1,000 commuters looks at the sky alone and decides whether to carry an umbrella. A darker sky raises each person's chance from 50% to 65%. What happens to the share carrying umbrellas?",
      options: [o("It barely changes", 0, 5), o("It rises by about 15 points", 10, 20), o("It rises by about 30 points", 25, 35), o("It rises by more than 60 points", 60, 101)],
      answer: 1,
      truth: () => 65 - 50,
    },
  ],
  after: [
    {
      id: "orchard-early",
      kind: "threshold",
      text: "An orchard is planted on a grid, with trees in 80% of the places at random. A root disease enters along one side and passes only between trees directly next to each other. Before it arrives, the grower removes trees until 70% of the places are planted. How much does the share of remaining trees that get infected fall?",
      options: [o("By less than 5 points", 0, 5), o("By about 10 points", 7, 15), o("By about 30 points", 25, 35), o("By more than 60 points", 60, 101)],
      answer: 0,
      truth: () => change(0.8, 0.7),
    },
    {
      id: "orchard-late",
      kind: "threshold",
      text: "A second orchard of the same kind has 65% of its places planted, and its grower thins it to 50%. How much does the share of remaining trees that get infected fall?",
      options: [o("By less than 5 points", 0, 5), o("By about 15 points", 10, 20), o("By about 30 points", 25, 35), o("By more than 60 points", 60, 101)],
      answer: 3,
      truth: () => change(0.65, 0.5),
    },
    {
      id: "orchard-choice",
      kind: "threshold",
      text: "Four orchards of the same kind face the same disease. You can afford to thin only one of them by 10 points. Where does it protect the largest share of the remaining trees?",
      options: [
        { text: "The one planted at 90%, cut to 80%" },
        { text: "The one planted at 80%, cut to 70%" },
        { text: "The one planted at 65%, cut to 55%" },
        { text: "The one planted at 45%, cut to 35%" },
      ],
      answer: 2,
      best: () => [change(0.9, 0.8), change(0.8, 0.7), change(0.65, 0.55), change(0.45, 0.35)],
    },
    {
      id: "lamps",
      kind: "independent",
      text: "A city has 1,000 street lamps, each with its own battery and no connection to the others. Better batteries cut each lamp's chance of being out from 65% to 50%. How much does the share of dark lamps fall?",
      options: [o("By less than 5 points", 0, 5), o("By about 15 points", 10, 20), o("By about 30 points", 25, 35), o("By more than 60 points", 60, 101)],
      answer: 1,
      truth: () => 65 - 50,
    },
    {
      id: "diagonal",
      kind: "threshold",
      text: "A new strain of the orchard disease can also pass diagonally between trees. How does that change the planting level at which outbreaks start to sweep through the whole orchard?",
      options: [
        { text: "It falls: even thinner orchards are swept" },
        { text: "It stays the same: only the speed changes" },
        { text: "It rises: orchards must be denser" },
        { text: "There is no longer any such level" },
      ],
      answer: 0,
      // At a planting level where the old strain fizzles, the new one sweeps.
      best: () => [100 * averageShare(diagonal, 0.5) - reach(0.5), 0, 0, 0],
    },
    {
      id: "where",
      kind: "concept",
      text: "In these orchards, what sets the planting level at which small outbreaks turn into large ones?",
      options: [
        { text: "How the trees' positions connect across the whole orchard" },
        { text: "A few especially infectious trees" },
        { text: "Each tree becoming easier to infect at that level" },
        { text: "The disease growing stronger as it spreads" },
      ],
      answer: 0,
    },
  ],
  later: [
    {
      id: "stadium-level",
      kind: "threshold",
      text: "In a large stadium, 40% of the seats are filled at random. A rumour starts along one side and passes only between people in directly neighbouring seats: beside, in front or behind. About what share of the people hear it?",
      options: [o("Under 15%", 0, 15), o("About 40%", 30, 50), o("About 65%", 55, 75), o("Nearly all of them", 90, 101)],
      answer: 0,
      truth: () => reach(0.4),
    },
    {
      id: "stadium-change",
      kind: "threshold",
      text: "At the next match 70% of the seats are filled instead of 55%. How much does the share of people who hear the rumour rise?",
      options: [o("By less than 5 points", 0, 5), o("By about 15 points", 10, 20), o("By about 30 points", 25, 35), o("By more than 60 points", 60, 101)],
      answer: 3,
      truth: () => change(0.55, 0.7),
    },
    {
      id: "exam",
      kind: "independent",
      text: "1,000 students sit an exam in separate rooms. A clearer textbook raises each student's own chance of passing from 55% to 70%. How much does the share who pass rise?",
      options: [o("By less than 5 points", 0, 5), o("By about 15 points", 10, 20), o("By about 30 points", 25, 35), o("By more than 60 points", 60, 101)],
      answer: 1,
      truth: () => 70 - 55,
    },
    {
      id: "vaccine-choice",
      kind: "threshold",
      text: "A town is a grid of houses, and an illness passes only between next-door houses that are not immune. Each vaccine drive makes another 10% of houses immune, chosen at random. Which drive cuts the spread among the houses still at risk the most?",
      options: [
        { text: "The one from 15% to 25% immune" },
        { text: "The one from 25% to 35% immune" },
        { text: "The one from 35% to 45% immune" },
        { text: "The one from 55% to 65% immune" },
      ],
      answer: 2,
      best: () => [change(0.85, 0.75), change(0.75, 0.65), change(0.65, 0.55), change(0.45, 0.35)],
    },
    {
      id: "official",
      kind: "concept",
      text: "In that town the first two drives seemed to do almost nothing, and the third stopped the illness. An official concludes that the third batch of vaccine was better. What is the best reply?",
      options: [
        { text: "All three batches could be equal, and the third worked because of the first two" },
        { text: "The official is right, because the same dose should have the same effect" },
        { text: "The illness must have been fading by itself" },
        { text: "The third drive must have reached the most infectious houses" },
      ],
      answer: 0,
    },
  ],
};

/** Score answers for one form. `answers` maps item id to { choice, sure }. */
export function score(form, answers) {
  const result = { right: 0, total: 0, sureAndWrong: 0, byKind: {} };
  for (const item of FORMS[form]) {
    const given = answers[item.id];
    const right = given?.choice === item.answer;
    const kind = (result.byKind[item.kind] ??= { right: 0, total: 0 });
    result.total++;
    kind.total++;
    if (right) {
      result.right++;
      kind.right++;
    } else if (given?.sure === "certain") result.sureAndWrong++;
  }
  return result;
}
